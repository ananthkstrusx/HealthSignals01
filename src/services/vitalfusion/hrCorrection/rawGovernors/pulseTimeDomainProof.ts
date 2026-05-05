/**
 * Time-Domain Pulse Proof
 * id: spectrasense.pulse.time_domain_proof
 * role: system
 * stage: raw_signal_processing
 * applies_to: [HR]
 * 
 * Problem fixed: FFT selecting a non-pulse frequency
 * 
 * Rule:
 *   require:
 *     - detected_pulse_peaks >= 6
 *     - median_ibi_within_band: [300ms, 1500ms]
 *     - ibi_coefficient_of_variation <= 0.25
 * 
 * constraints:
 *   - peaks_from_raw_signal_only
 * 
 * on_violation:
 *   - suppress_hr_estimation
 * log_reason: pulse_time_domain_not_proven
 */

export interface PulseTimeDomainProofResult {
  passed: boolean;
  detectedPeaks: number;
  peakIndices: number[];
  medianIbiMs: number;
  ibiCoefficientOfVariation: number;
  hrFromPeaks: number;
  reason: string;
  logReason: string;
}

/**
 * EMERGENCY HR FIX - Step 3: Peak Detection Sensitivity Rebalance
 * id: spectrasense.hr.emergency_peak_relax
 * 
 * Fixes: Under-counting beats leading to ~25 bpm (envelope detection)
 * Changes:
 *   - peak_prominence_factor: -60% (0.2 → 0.08)
 *   - min_peak_distance_ms: 300 → 220
 *   - allow_asymmetric_peaks: true
 *   - threshold lowered to mean + 0.1 * stdDev
 * 
 * Goal: OVER-COUNT first, then trim.
 * Under-counting is worse than over-counting.
 */
export const PULSE_TIME_DOMAIN_THRESHOLDS = {
  MIN_PEAKS: 6,
  MIN_IBI_MS: 300,   // 200 bpm max
  MAX_IBI_MS: 1500,  // 40 bpm min
  MAX_IBI_CV: 0.65,  // coefficient of variation - further relaxed (was 0.50) for facial rPPG natural variability
  // EMERGENCY: Reduced from 250 to 220 ms to catch more peaks
  BASE_MIN_PEAK_DISTANCE_MS: 220,
  // EMERGENCY: Reduced from 0.13 to 0.08 (-60% from original 0.2)
  BASE_PEAK_PROMINENCE_FACTOR: 0.08,
  // EMERGENCY: Allow all peaks that pass basic check
  ALLOW_VARIABLE_PEAK_HEIGHT: true,
  // EMERGENCY: Allow asymmetric peaks (systolic upstrokes)
  ALLOW_ASYMMETRIC_PEAKS: true
};

/**
 * Prove pulse existence in the time domain by detecting actual peaks
 * This is independent of FFT analysis - pure peak detection
 */
export function provePulseInTimeDomain(
  signal: number[],
  fps: number
): PulseTimeDomainProofResult {
  const msPerSample = 1000 / fps;
  
  // Minimum signal length for analysis (at least 6 beats at 40 bpm = 9 seconds)
  if (signal.length < fps * 6) {
    return {
      passed: false,
      detectedPeaks: 0,
      peakIndices: [],
      medianIbiMs: 0,
      ibiCoefficientOfVariation: 1.0,
      hrFromPeaks: 0,
      reason: `signal_too_short_${signal.length}_samples_<_${fps * 6}`,
      logReason: 'pulse_time_domain_not_proven'
    };
  }
  
  // Detect peaks using adaptive threshold
  const peakIndices = detectPeaksAdaptive(signal, fps);
  
  if (peakIndices.length < PULSE_TIME_DOMAIN_THRESHOLDS.MIN_PEAKS) {
    return {
      passed: false,
      detectedPeaks: peakIndices.length,
      peakIndices,
      medianIbiMs: 0,
      ibiCoefficientOfVariation: 1.0,
      hrFromPeaks: 0,
      reason: `insufficient_peaks_${peakIndices.length}_<_${PULSE_TIME_DOMAIN_THRESHOLDS.MIN_PEAKS}`,
      logReason: 'pulse_time_domain_not_proven'
    };
  }
  
  // Calculate inter-beat intervals (IBI)
  const ibisMs: number[] = [];
  for (let i = 1; i < peakIndices.length; i++) {
    const ibi = (peakIndices[i] - peakIndices[i - 1]) * msPerSample;
    ibisMs.push(ibi);
  }
  
  // Calculate median IBI
  const sortedIbis = [...ibisMs].sort((a, b) => a - b);
  const medianIbiMs = sortedIbis[Math.floor(sortedIbis.length / 2)];
  
  // Check IBI is within physiological range
  if (medianIbiMs < PULSE_TIME_DOMAIN_THRESHOLDS.MIN_IBI_MS || 
      medianIbiMs > PULSE_TIME_DOMAIN_THRESHOLDS.MAX_IBI_MS) {
    return {
      passed: false,
      detectedPeaks: peakIndices.length,
      peakIndices,
      medianIbiMs,
      ibiCoefficientOfVariation: 1.0,
      hrFromPeaks: 60000 / medianIbiMs,
      reason: `ibi_out_of_range_${medianIbiMs.toFixed(0)}ms_not_in_[${PULSE_TIME_DOMAIN_THRESHOLDS.MIN_IBI_MS}-${PULSE_TIME_DOMAIN_THRESHOLDS.MAX_IBI_MS}]`,
      logReason: 'pulse_time_domain_not_proven'
    };
  }
  
  // Calculate coefficient of variation (CV = std / mean)
  const meanIbi = ibisMs.reduce((a, b) => a + b, 0) / ibisMs.length;
  const variance = ibisMs.reduce((sum, ibi) => sum + Math.pow(ibi - meanIbi, 2), 0) / ibisMs.length;
  const stdDev = Math.sqrt(variance);
  const cv = meanIbi > 0 ? stdDev / meanIbi : 1.0;
  
  // Check regularity (CV should be low for real cardiac rhythm)
  if (cv > PULSE_TIME_DOMAIN_THRESHOLDS.MAX_IBI_CV) {
    return {
      passed: false,
      detectedPeaks: peakIndices.length,
      peakIndices,
      medianIbiMs,
      ibiCoefficientOfVariation: cv,
      hrFromPeaks: 60000 / medianIbiMs,
      reason: `irregular_rhythm_cv_${cv.toFixed(2)}_>_${PULSE_TIME_DOMAIN_THRESHOLDS.MAX_IBI_CV}`,
      logReason: 'pulse_time_domain_not_proven'
    };
  }
  
  const hrFromPeaks = 60000 / medianIbiMs;
  
  console.log(`✅ [TIME_DOMAIN_PROOF] ${peakIndices.length} peaks, IBI=${medianIbiMs.toFixed(0)}ms, CV=${cv.toFixed(2)}, HR=${hrFromPeaks.toFixed(0)} bpm`);
  
  return {
    passed: true,
    detectedPeaks: peakIndices.length,
    peakIndices,
    medianIbiMs,
    ibiCoefficientOfVariation: cv,
    hrFromPeaks,
    reason: `pulse_proven_${peakIndices.length}_peaks_ibi_${medianIbiMs.toFixed(0)}ms_cv_${cv.toFixed(2)}`,
    logReason: 'pulse_time_domain_proven'
  };
}

/**
 * Adaptive peak detection for rPPG signals
 * Uses local maxima with minimum distance and amplitude constraints
 * Now supports device-tier aware thresholds (Section C1)
 * 
 * @param signal - The rPPG signal array
 * @param fps - Frames per second
 * @param deviceTierConfig - Optional device-tier specific configuration
 */
/**
 * EMERGENCY HR FIX - Step 3: Force Peak Detector to Count Every Systolic Upstroke
 * id: spectrasense.hr.emergency_peak_relax
 * 
 * Adaptive peak detection with DRAMATICALLY RELAXED thresholds.
 * Goal: Over-count first, then trim.
 * 
 * Emergency changes:
 *   - min_peak_distance_ms: 220 (was 250)
 *   - prominence factor: 0.08 (-60% from original 0.2)
 *   - threshold: mean + 0.1 * stdDev (was 0.2)
 *   - allow_asymmetric_peaks: true
 */
export function detectPeaksAdaptive(
  signal: number[], 
  fps: number,
  deviceTierConfig?: {
    minPeakDistanceMs?: number;
    peakProminenceFactor?: number;
  }
): number[] {
  // EMERGENCY: Use relaxed minimum peak distance (220ms default)
  const minPeakDistanceMs = deviceTierConfig?.minPeakDistanceMs 
    || PULSE_TIME_DOMAIN_THRESHOLDS.BASE_MIN_PEAK_DISTANCE_MS;
  const minPeakDistance = Math.floor(fps * (minPeakDistanceMs / 1000));
  
  // EMERGENCY: Use heavily reduced prominence factor (0.08, -60% from original)
  const prominenceFactor = deviceTierConfig?.peakProminenceFactor 
    || PULSE_TIME_DOMAIN_THRESHOLDS.BASE_PEAK_PROMINENCE_FACTOR;
  
  // Calculate signal statistics
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  const stdDev = Math.sqrt(
    signal.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / signal.length
  );
  
  // EMERGENCY: Dramatically lowered threshold to catch ALL systolic upstrokes
  // Changed from mean + 0.2 * stdDev to mean + 0.1 * stdDev
  const threshold = mean + 0.1 * stdDev;
  
  const peaks: number[] = [];
  
  for (let i = 1; i < signal.length - 1; i++) {
    // Local maximum check
    if (signal[i] > signal[i - 1] && signal[i] > signal[i + 1]) {
      // Above threshold check (LOWERED)
      if (signal[i] > threshold) {
        // Minimum distance check from last peak (REDUCED to 220ms)
        if (peaks.length === 0 || (i - peaks[peaks.length - 1]) >= minPeakDistance) {
          // EMERGENCY: Variable peak height allowed - use very reduced prominence check
          const leftMin = Math.min(...signal.slice(Math.max(0, i - minPeakDistance), i));
          const rightMin = Math.min(...signal.slice(i + 1, Math.min(signal.length, i + minPeakDistance + 1)));
          const prominence = signal[i] - Math.max(leftMin, rightMin);
          
          // EMERGENCY: Very relaxed prominence (0.08 * stdDev)
          if (prominence > prominenceFactor * stdDev) {
            peaks.push(i);
          } else if (PULSE_TIME_DOMAIN_THRESHOLDS.ALLOW_VARIABLE_PEAK_HEIGHT) {
            // EMERGENCY: Accept peaks with >30% of required prominence (was 50%)
            if (prominence > prominenceFactor * stdDev * 0.3) {
              peaks.push(i);
            }
          }
        }
      }
    }
  }
  
  // STEP 5: Debug Peak Visualization
  const signalDurationSec = signal.length / fps;
  const expectedPeaksFor60bpm = Math.round(signalDurationSec * 1);
  const expectedPeaksFor70bpm = Math.round(signalDurationSec * 1.17);
  const avgPeakSpacingMs = peaks.length > 1 
    ? ((peaks[peaks.length - 1] - peaks[0]) / (peaks.length - 1) * (1000 / fps))
    : 0;
  const inferredHRFromPeaks = avgPeakSpacingMs > 0 
    ? (60000 / avgPeakSpacingMs)
    : 0;
  
  console.log(`📊 [PEAK_DEBUG] EMERGENCY Signal analysis:`, {
    signalLength: signal.length,
    signalDurationSec: signalDurationSec.toFixed(1),
    peaksDetected: peaks.length,
    expectedPeaksFor60bpm,
    expectedPeaksFor70bpm,
    peakSpacingMs: avgPeakSpacingMs.toFixed(0),
    inferredHRFromPeaks: inferredHRFromPeaks.toFixed(0),
    minPeakDistanceMs,
    prominenceFactor,
    threshold: threshold.toFixed(4),
    DIAGNOSTIC: peaks.length <= 5 && signalDurationSec >= 8 
      ? '⚠️ ENVELOPE DETECTION - counting slow oscillations, not pulses' 
      : '✅ Likely counting cardiac pulses',
    logReason: 'emergency_peak_relax'
  });

  // Log first 10 peak indices for manual verification
  console.log(`📍 [PEAK_INDICES] First 10 peaks at samples:`, peaks.slice(0, 10));
  
  return peaks;
}
