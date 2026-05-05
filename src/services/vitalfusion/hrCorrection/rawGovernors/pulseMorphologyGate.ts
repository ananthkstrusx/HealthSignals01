/**
 * Pulse Morphology Gate
 * id: spectrasense.pulse.morphology_gate
 * role: system
 * stage: raw_signal_processing
 * applies_to: [HR]
 * 
 * Problem fixed: Sinusoidal lighting/exposure oscillations posing as HR
 * 
 * Rule:
 *   require:
 *     - pulse_shape_asymmetry_score >= 0.25
 *     - systolic_upstroke_time < diastolic_decay_time
 * 
 * on_violation:
 *   - suppress_hr_estimation
 * log_reason: pulse_morphology_absent
 */

export interface PulseMorphologyResult {
  passed: boolean;
  asymmetryScore: number;
  systolicUpstrokeMs: number;
  diastolicDecayMs: number;
  upstrokeRatio: number;
  reason: string;
  logReason: string;
}

/**
 * A2: Pulse Morphology Relaxation (Controlled)
 * id: spectrasense.hr.morphology_relaxation
 * 
 * Fixes: Over-rejection of valid pulses
 * Changes:
 *   - MIN_ASYMMETRY_SCORE: 0.25 → 0.18
 *   - SYSTOLIC_DIASTOLIC_RATIO_TOLERANCE: 'wide'
 *   - Explicit pure sinusoid rejection
 */
export const PULSE_MORPHOLOGY_THRESHOLDS = {
  // A2: Relaxed from 0.25 to 0.18 to accept more valid pulses
  MIN_ASYMMETRY_SCORE: 0.18,
  MIN_UPSTROKE_RATIO: 0.2,          // systolic should be faster than diastolic
  MAX_UPSTROKE_RATIO: 0.6,          // but not too fast (artifact)
  // A2: Wide tolerance for systolic/diastolic ratio
  SYSTOLIC_DIASTOLIC_RATIO_TOLERANCE: 'wide' as const,
  // A2: Pure sinusoid detection threshold (reject if symmetry > 0.95)
  MAX_SINUSOID_SYMMETRY: 0.95
};

/**
 * Get device-tier adjusted asymmetry threshold (Section C2)
 * @param deviceAsymmetryMin - Device-tier specific minimum from deviceTierClassifier
 */
export function getDeviceTierAdjustedAsymmetryMin(deviceAsymmetryMin?: number): number {
  return deviceAsymmetryMin ?? PULSE_MORPHOLOGY_THRESHOLDS.MIN_ASYMMETRY_SCORE;
}

/**
 * Check if the pulse waveform has proper cardiac morphology
 * Real cardiac pulses have asymmetric shape: fast systolic rise, slower diastolic decay
 * Sinusoidal artifacts (lighting) are symmetric
 */
export function checkPulseMorphology(
  signal: number[],
  fps: number,
  peakIndices: number[]
): PulseMorphologyResult {
  const msPerSample = 1000 / fps;
  
  // Need at least 3 peaks to analyze morphology
  if (peakIndices.length < 3) {
    return {
      passed: false,
      asymmetryScore: 0,
      systolicUpstrokeMs: 0,
      diastolicDecayMs: 0,
      upstrokeRatio: 0.5,
      reason: 'insufficient_peaks_for_morphology_analysis',
      logReason: 'pulse_morphology_absent'
    };
  }
  
  const upstrokeTimes: number[] = [];
  const decayTimes: number[] = [];
  
  // Analyze each beat's morphology
  for (let i = 0; i < peakIndices.length - 1; i++) {
    const peakIdx = peakIndices[i];
    const nextPeakIdx = peakIndices[i + 1];
    
    // Find trough before this peak (diastolic minimum)
    let troughBeforeIdx = peakIdx;
    let minVal = signal[peakIdx];
    const searchBack = Math.min(peakIdx, Math.floor((nextPeakIdx - peakIdx) / 2));
    for (let j = peakIdx - 1; j >= peakIdx - searchBack && j >= 0; j--) {
      if (signal[j] < minVal) {
        minVal = signal[j];
        troughBeforeIdx = j;
      }
    }
    
    // Find trough after this peak (next diastolic minimum)
    let troughAfterIdx = peakIdx;
    minVal = signal[peakIdx];
    const searchForward = Math.min(nextPeakIdx - peakIdx, Math.floor((nextPeakIdx - peakIdx) * 0.7));
    for (let j = peakIdx + 1; j <= peakIdx + searchForward && j < signal.length; j++) {
      if (signal[j] < minVal) {
        minVal = signal[j];
        troughAfterIdx = j;
      }
    }
    
    // Calculate upstroke (trough before → peak) and decay (peak → trough after)
    const upstrokeSamples = peakIdx - troughBeforeIdx;
    const decaySamples = troughAfterIdx - peakIdx;
    
    if (upstrokeSamples > 0 && decaySamples > 0) {
      upstrokeTimes.push(upstrokeSamples * msPerSample);
      decayTimes.push(decaySamples * msPerSample);
    }
  }
  
  if (upstrokeTimes.length === 0) {
    return {
      passed: false,
      asymmetryScore: 0,
      systolicUpstrokeMs: 0,
      diastolicDecayMs: 0,
      upstrokeRatio: 0.5,
      reason: 'no_valid_beats_for_morphology_analysis',
      logReason: 'pulse_morphology_absent'
    };
  }
  
  // Calculate median values (robust to outliers)
  upstrokeTimes.sort((a, b) => a - b);
  decayTimes.sort((a, b) => a - b);
  const medianUpstroke = upstrokeTimes[Math.floor(upstrokeTimes.length / 2)];
  const medianDecay = decayTimes[Math.floor(decayTimes.length / 2)];
  
  // Calculate asymmetry score: 1.0 = fully asymmetric (cardiac), 0.0 = symmetric (artifact)
  // Cardiac pulse: upstroke < decay (fast rise, slow fall)
  const totalTime = medianUpstroke + medianDecay;
  const upstrokeRatio = totalTime > 0 ? medianUpstroke / totalTime : 0.5;
  
  // Asymmetry score: how different from 50/50 symmetric
  // upstrokeRatio of 0.3 means 30% upstroke, 70% decay → asymmetry = 0.4
  const asymmetryScore = Math.abs(upstrokeRatio - 0.5) * 2;
  
  // A2: Check cardiac morphology with relaxed thresholds
  const hasAsymmetry = asymmetryScore >= PULSE_MORPHOLOGY_THRESHOLDS.MIN_ASYMMETRY_SCORE;
  const hasFastUpstroke = upstrokeRatio >= PULSE_MORPHOLOGY_THRESHOLDS.MIN_UPSTROKE_RATIO &&
                          upstrokeRatio <= PULSE_MORPHOLOGY_THRESHOLDS.MAX_UPSTROKE_RATIO;
  const upstrokeFasterThanDecay = medianUpstroke < medianDecay;
  
  // A2: Explicit pure sinusoid rejection (symmetric waveforms with near 0.5 ratio)
  const isPureSinusoid = asymmetryScore < 0.05 && 
                         Math.abs(upstrokeRatio - 0.5) < 0.05;
  
  // A2: With wide tolerance, accept if either asymmetry OR upstroke pattern is valid
  let passed: boolean;
  if (PULSE_MORPHOLOGY_THRESHOLDS.SYSTOLIC_DIASTOLIC_RATIO_TOLERANCE === 'wide') {
    // Wide tolerance: accept if asymmetric enough OR has valid upstroke pattern
    passed = !isPureSinusoid && (hasAsymmetry || (hasFastUpstroke && upstrokeFasterThanDecay));
  } else {
    // Strict: require both asymmetry and correct upstroke
    passed = hasAsymmetry && upstrokeFasterThanDecay && !isPureSinusoid;
  }
  
  let reason: string;
  if (!passed) {
    if (isPureSinusoid) {
      reason = `pure_sinusoid_rejected_asymmetry_${asymmetryScore.toFixed(2)}_ratio_${upstrokeRatio.toFixed(2)}`;
    } else if (!hasAsymmetry) {
      reason = `symmetric_waveform_asymmetry_${asymmetryScore.toFixed(2)}_<_${PULSE_MORPHOLOGY_THRESHOLDS.MIN_ASYMMETRY_SCORE}`;
    } else if (!upstrokeFasterThanDecay) {
      reason = `inverted_morphology_upstroke_${medianUpstroke.toFixed(0)}ms_>=_decay_${medianDecay.toFixed(0)}ms`;
    } else {
      reason = `abnormal_upstroke_ratio_${upstrokeRatio.toFixed(2)}`;
    }
  } else {
    reason = `cardiac_morphology_valid_asymmetry_${asymmetryScore.toFixed(2)}_upstroke_${medianUpstroke.toFixed(0)}ms_decay_${medianDecay.toFixed(0)}ms`;
  }
  
  if (!passed) {
    console.log(`🚫 [A2_MORPHOLOGY_GATE] ${reason}`);
  } else {
    console.log(`✅ [A2_MORPHOLOGY_GATE] Pulse morphology valid (relaxed): asymmetry=${asymmetryScore.toFixed(2)}, ratio=${upstrokeRatio.toFixed(2)}, log_reason=hr_morphology_relaxed`);
  }
  
  return {
    passed,
    asymmetryScore,
    systolicUpstrokeMs: medianUpstroke,
    diastolicDecayMs: medianDecay,
    upstrokeRatio,
    reason,
    logReason: passed ? 'hr_morphology_relaxed' : 'pulse_morphology_absent'
  };
}
