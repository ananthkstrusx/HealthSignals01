/**
 * Pulse Detectability Verdict
 * id: spectrasense.hr.pulse_detectability_verdict
 * role: system
 * stage: gating
 * applies_to: [HR]
 * 
 * PHASE 1 — GATING (MANDATORY)
 * If pulse_not_detectable == true:
 *   - suppress_hr
 *   - skip_all_hr_computation
 * 
 * 🔑 If pulse is not proven → HR MUST NOT EXIST
 * This alone kills the 25 bpm bug.
 */

import { detectPeaksAdaptive } from './pulseTimeDomainProof';

export interface PulseDetectabilityVerdictResult {
  pulseDetectable: boolean;
  verdict: 'PULSE_PROVEN' | 'PULSE_NOT_PROVEN' | 'INSUFFICIENT_SIGNAL';
  beatCount: number;
  windowSeconds: number;
  peakIndices: number[];
  reason: string;
  logReason: 'pulse_not_detectable' | 'pulse_proven' | 'insufficient_signal';
}

export interface BeatCountingResult {
  beatCount: number;
  windowSeconds: number;
  hrTimeDomain: number;
  peakIndices: number[];
  ibisMs: number[];
  medianIbiMs: number;
  reason: string;
  logReason: 'hr_computed_by_beat_count';
}

export interface PhysiologicalBoundsResult {
  passed: boolean;
  hrTimeDomain: number;
  violation: 'below_floor' | 'above_ceiling' | null;
  reason: string;
  logReason: 'hr_outside_physiological_bounds' | 'hr_within_physiological_bounds';
}

export interface FrequencyValidationResult {
  passed: boolean;
  hrTimeDomain: number;
  hrFFT: number;
  difference: number;
  maxAllowedDifference: number;
  reason: string;
  logReason: 'hr_frequency_mismatch' | 'hr_frequency_validated';
}

export interface BaselineConsistencyResult {
  passed: boolean;
  hrTimeDomain: number;
  hrBaseline: number | null;
  baselineValid: boolean;
  deviation: number;
  maxDeviation: number;
  reason: string;
  logReason: 'hr_baseline_violation' | 'hr_baseline_consistent';
}

export interface DisplayLogicResult {
  hrSuppressed: boolean;
  displayValue: number | null;
  userMessage: string | null;
  reason: string;
}

/**
 * Complete Pulse Detectability Verdict Pipeline Result
 */
export interface PulseVerdictPipelineResult {
  // Phase 1: Gating
  gatingResult: PulseDetectabilityVerdictResult;
  
  // Phase 2: Beat Counting (only if gating passed)
  beatCountingResult: BeatCountingResult | null;
  
  // Phase 3: Physiological Bounds (only if beat counting valid)
  physiologicalBoundsResult: PhysiologicalBoundsResult | null;
  
  // Phase 4: Frequency Validation (only if bounds passed)
  frequencyValidationResult: FrequencyValidationResult | null;
  
  // Phase 5: Baseline Consistency (only if frequency validated)
  baselineConsistencyResult: BaselineConsistencyResult | null;
  
  // Final Output
  displayLogic: DisplayLogicResult;
  
  // Summary
  finalHR: number | null;
  hrSuppressed: boolean;
  suppressionReason: string | null;
  pipelinePhaseReached: 'gating' | 'beat_counting' | 'physiological_bounds' | 'frequency_validation' | 'baseline_consistency' | 'complete';
}

// ═══════════════════════════════════════════════════════════════════════
// CONFIGURATION CONSTANTS
// ═══════════════════════════════════════════════════════════════════════

export const PULSE_DETECTABILITY_CONFIG = {
  // Phase 1: Gating
  MIN_PEAKS_FOR_PULSE: 6,
  MIN_SIGNAL_DURATION_SEC: 6,
  
  // Phase 2: Beat Counting Window
  BEAT_COUNTING_WINDOW_SEC: 12,
  
  // Phase 3: Physiological Bounds (HARD)
  HR_FLOOR_BPM: 40,
  HR_CEILING_BPM: 120,
  
  // Phase 4: Frequency Validation
  MAX_TIME_FREQ_DIFFERENCE_BPM: 10,
  
  // Phase 5: Baseline Consistency
  MAX_BASELINE_DEVIATION_BPM: 20,
} as const;

export const PULSE_VERDICT_IDS = {
  PULSE_DETECTABILITY: 'spectrasense.hr.pulse_detectability_verdict',
  BEAT_COUNTING: 'spectrasense.hr.beat_counting',
  PHYSIOLOGICAL_BOUNDS: 'spectrasense.hr.physiological_bounds',
  FREQUENCY_VALIDATION: 'spectrasense.hr.frequency_validation',
  BASELINE_CONSISTENCY: 'spectrasense.hr.baseline_consistency',
  DISPLAY_LOGIC: 'spectrasense.hr.display_logic',
} as const;

export const PULSE_VERDICT_LOG_REASONS = {
  PULSE_NOT_DETECTABLE: 'pulse_not_detectable',
  PULSE_PROVEN: 'pulse_proven',
  INSUFFICIENT_SIGNAL: 'insufficient_signal',
  HR_COMPUTED_BY_BEAT_COUNT: 'hr_computed_by_beat_count',
  HR_OUTSIDE_PHYSIOLOGICAL_BOUNDS: 'hr_outside_physiological_bounds',
  HR_WITHIN_PHYSIOLOGICAL_BOUNDS: 'hr_within_physiological_bounds',
  HR_FREQUENCY_MISMATCH: 'hr_frequency_mismatch',
  HR_FREQUENCY_VALIDATED: 'hr_frequency_validated',
  HR_BASELINE_VIOLATION: 'hr_baseline_violation',
  HR_BASELINE_CONSISTENT: 'hr_baseline_consistent',
} as const;

// ═══════════════════════════════════════════════════════════════════════
// PHASE 1: GATING — PULSE DETECTABILITY VERDICT
// ═══════════════════════════════════════════════════════════════════════

/**
 * PHASE 1: Pulse Detectability Verdict
 * id: spectrasense.hr.pulse_detectability_verdict
 * 
 * Rule:
 *   if: pulse_not_detectable == true
 *   then:
 *     - suppress_hr
 *     - skip_all_hr_computation
 * 
 * 🔑 If pulse is not proven → HR MUST NOT EXIST
 */
export function checkPulseDetectabilityVerdict(
  signal: number[],
  fps: number
): PulseDetectabilityVerdictResult {
  const signalDurationSec = signal.length / fps;
  
  // Check minimum signal duration
  if (signalDurationSec < PULSE_DETECTABILITY_CONFIG.MIN_SIGNAL_DURATION_SEC) {
    console.log(`🚫 [${PULSE_VERDICT_IDS.PULSE_DETECTABILITY}] Signal too short: ${signalDurationSec.toFixed(1)}s < ${PULSE_DETECTABILITY_CONFIG.MIN_SIGNAL_DURATION_SEC}s`);
    return {
      pulseDetectable: false,
      verdict: 'INSUFFICIENT_SIGNAL',
      beatCount: 0,
      windowSeconds: signalDurationSec,
      peakIndices: [],
      reason: `signal_duration_${signalDurationSec.toFixed(1)}s_<_${PULSE_DETECTABILITY_CONFIG.MIN_SIGNAL_DURATION_SEC}s`,
      logReason: 'insufficient_signal'
    };
  }
  
  // Detect peaks to determine pulse detectability
  const peakIndices = detectPeaksAdaptive(signal, fps);
  const beatCount = peakIndices.length;
  
  // Check if enough peaks detected
  if (beatCount < PULSE_DETECTABILITY_CONFIG.MIN_PEAKS_FOR_PULSE) {
    console.log(`🚫 [${PULSE_VERDICT_IDS.PULSE_DETECTABILITY}] PULSE NOT DETECTABLE: ${beatCount} peaks < ${PULSE_DETECTABILITY_CONFIG.MIN_PEAKS_FOR_PULSE} required`);
    console.log(`   ⚠️ This blocks ALL HR computation - the 25 bpm bug cannot occur`);
    return {
      pulseDetectable: false,
      verdict: 'PULSE_NOT_PROVEN',
      beatCount,
      windowSeconds: signalDurationSec,
      peakIndices,
      reason: `insufficient_beats_${beatCount}_<_${PULSE_DETECTABILITY_CONFIG.MIN_PEAKS_FOR_PULSE}`,
      logReason: 'pulse_not_detectable'
    };
  }
  
  console.log(`✅ [${PULSE_VERDICT_IDS.PULSE_DETECTABILITY}] PULSE PROVEN: ${beatCount} peaks detected in ${signalDurationSec.toFixed(1)}s`);
  return {
    pulseDetectable: true,
    verdict: 'PULSE_PROVEN',
    beatCount,
    windowSeconds: signalDurationSec,
    peakIndices,
    reason: `pulse_proven_${beatCount}_peaks_in_${signalDurationSec.toFixed(1)}s`,
    logReason: 'pulse_proven'
  };
}

// ═══════════════════════════════════════════════════════════════════════
// PHASE 2: BEAT COUNTING (PRIMARY HR COMPUTATION)
// ═══════════════════════════════════════════════════════════════════════

/**
 * PHASE 2: Beat Counting Window
 * id: spectrasense.hr.beat_counting
 * 
 * Precondition: pulse_detectable == true
 * 
 * Rule:
 *   compute:
 *     hr_time_domain = (beat_count / window_seconds) * 60
 * 
 * Parameters:
 *   window_seconds: 12
 * 
 * Purpose: Compute HR only from discrete beats.
 * You cannot count envelopes. You can only count beats.
 */
export function computeBeatCountingHR(
  signal: number[],
  fps: number,
  windowSeconds: number = PULSE_DETECTABILITY_CONFIG.BEAT_COUNTING_WINDOW_SEC
): BeatCountingResult {
  // Use specified window or full signal
  const windowSamples = Math.min(signal.length, Math.round(fps * windowSeconds));
  const windowSignal = signal.slice(-windowSamples);
  const actualWindowSec = windowSamples / fps;
  
  // Detect peaks in window
  const peakIndices = detectPeaksAdaptive(windowSignal, fps);
  const beatCount = peakIndices.length;
  
  // Calculate IBIs
  const ibisMs: number[] = [];
  const msPerSample = 1000 / fps;
  for (let i = 1; i < peakIndices.length; i++) {
    ibisMs.push((peakIndices[i] - peakIndices[i - 1]) * msPerSample);
  }
  
  // Median IBI
  const sortedIbis = [...ibisMs].sort((a, b) => a - b);
  const medianIbiMs = sortedIbis.length > 0 ? sortedIbis[Math.floor(sortedIbis.length / 2)] : 0;
  
  // Calculate HR using beat count method (PRIMARY COMPUTATION)
  // hr_time_domain = (beat_count / window_seconds) * 60
  const hrTimeDomain = (beatCount / actualWindowSec) * 60;
  
  console.log(`📊 [${PULSE_VERDICT_IDS.BEAT_COUNTING}] HR = (${beatCount} beats / ${actualWindowSec.toFixed(1)}s) × 60 = ${hrTimeDomain.toFixed(1)} bpm`);
  console.log(`   Median IBI: ${medianIbiMs.toFixed(0)}ms, HR from IBI: ${medianIbiMs > 0 ? (60000 / medianIbiMs).toFixed(1) : 'N/A'} bpm`);
  
  return {
    beatCount,
    windowSeconds: actualWindowSec,
    hrTimeDomain: Math.round(hrTimeDomain * 10) / 10,
    peakIndices,
    ibisMs,
    medianIbiMs,
    reason: `hr_${hrTimeDomain.toFixed(0)}_from_${beatCount}_beats_in_${actualWindowSec.toFixed(1)}s`,
    logReason: 'hr_computed_by_beat_count'
  };
}

// ═══════════════════════════════════════════════════════════════════════
// PHASE 3: PHYSIOLOGICAL FLOOR & CEILING (HARD)
// ═══════════════════════════════════════════════════════════════════════

/**
 * PHASE 3: Physiological Bounds
 * id: spectrasense.hr.physiological_bounds
 * 
 * Rule:
 *   forbid_if:
 *     - hr_time_domain < 40
 *     - hr_time_domain > 120
 *   on_violation:
 *     - suppress_hr
 * 
 * ⚠️ 25 bpm can never pass this gate
 */
export function checkPhysiologicalBounds(
  hrTimeDomain: number
): PhysiologicalBoundsResult {
  const { HR_FLOOR_BPM, HR_CEILING_BPM } = PULSE_DETECTABILITY_CONFIG;
  
  // Check floor (KILLS 25 bpm bug)
  if (hrTimeDomain < HR_FLOOR_BPM) {
    console.log(`🚫 [${PULSE_VERDICT_IDS.PHYSIOLOGICAL_BOUNDS}] HR ${hrTimeDomain.toFixed(1)} < ${HR_FLOOR_BPM} FLOOR - SUPPRESSED`);
    console.log(`   ⚠️ This is likely envelope detection, not cardiac pulse`);
    return {
      passed: false,
      hrTimeDomain,
      violation: 'below_floor',
      reason: `hr_${hrTimeDomain.toFixed(0)}_below_floor_${HR_FLOOR_BPM}`,
      logReason: 'hr_outside_physiological_bounds'
    };
  }
  
  // Check ceiling
  if (hrTimeDomain > HR_CEILING_BPM) {
    console.log(`🚫 [${PULSE_VERDICT_IDS.PHYSIOLOGICAL_BOUNDS}] HR ${hrTimeDomain.toFixed(1)} > ${HR_CEILING_BPM} CEILING - SUPPRESSED`);
    return {
      passed: false,
      hrTimeDomain,
      violation: 'above_ceiling',
      reason: `hr_${hrTimeDomain.toFixed(0)}_above_ceiling_${HR_CEILING_BPM}`,
      logReason: 'hr_outside_physiological_bounds'
    };
  }
  
  console.log(`✅ [${PULSE_VERDICT_IDS.PHYSIOLOGICAL_BOUNDS}] HR ${hrTimeDomain.toFixed(1)} within [${HR_FLOOR_BPM}-${HR_CEILING_BPM}] bounds`);
  return {
    passed: true,
    hrTimeDomain,
    violation: null,
    reason: `hr_${hrTimeDomain.toFixed(0)}_within_bounds_[${HR_FLOOR_BPM}-${HR_CEILING_BPM}]`,
    logReason: 'hr_within_physiological_bounds'
  };
}

// ═══════════════════════════════════════════════════════════════════════
// PHASE 4: FREQUENCY VALIDATION (SECONDARY ONLY)
// FFT is now a sanity check, never a selector.
// ═══════════════════════════════════════════════════════════════════════

/**
 * PHASE 4: Frequency Coherence Check
 * id: spectrasense.hr.frequency_validation
 * 
 * Rule:
 *   require:
 *     - abs(hr_fft - hr_time_domain) <= 10
 *   on_violation:
 *     - suppress_hr
 * 
 * FFT is now a sanity check, never a selector.
 */
export function checkFrequencyValidation(
  hrTimeDomain: number,
  hrFFT: number,
  maxDifference: number = PULSE_DETECTABILITY_CONFIG.MAX_TIME_FREQ_DIFFERENCE_BPM
): FrequencyValidationResult {
  const difference = Math.abs(hrFFT - hrTimeDomain);
  const passed = difference <= maxDifference;
  
  if (!passed) {
    console.log(`🚫 [${PULSE_VERDICT_IDS.FREQUENCY_VALIDATION}] |FFT(${hrFFT.toFixed(0)}) - Time(${hrTimeDomain.toFixed(0)})| = ${difference.toFixed(1)} > ${maxDifference} - MISMATCH`);
    console.log(`   FFT is a sanity check only - beat counting is PRIMARY`);
    return {
      passed: false,
      hrTimeDomain,
      hrFFT,
      difference,
      maxAllowedDifference: maxDifference,
      reason: `frequency_mismatch_|${hrFFT.toFixed(0)}-${hrTimeDomain.toFixed(0)}|=${difference.toFixed(1)}_>_${maxDifference}`,
      logReason: 'hr_frequency_mismatch'
    };
  }
  
  console.log(`✅ [${PULSE_VERDICT_IDS.FREQUENCY_VALIDATION}] FFT(${hrFFT.toFixed(0)}) ≈ Time(${hrTimeDomain.toFixed(0)}) ±${difference.toFixed(1)} bpm`);
  return {
    passed: true,
    hrTimeDomain,
    hrFFT,
    difference,
    maxAllowedDifference: maxDifference,
    reason: `frequency_validated_|${hrFFT.toFixed(0)}-${hrTimeDomain.toFixed(0)}|=${difference.toFixed(1)}_<=_${maxDifference}`,
    logReason: 'hr_frequency_validated'
  };
}

// ═══════════════════════════════════════════════════════════════════════
// PHASE 5: BASELINE & CONSISTENCY
// ═══════════════════════════════════════════════════════════════════════

/**
 * PHASE 5: Baseline Consistency
 * id: spectrasense.hr.baseline_consistency
 * 
 * Precondition: baseline_status == VALID
 * 
 * Rule:
 *   forbid_if:
 *     - abs(hr_time_domain - hr_baseline) > 20
 *   on_violation:
 *     - suppress_hr
 */
export function checkBaselineConsistency(
  hrTimeDomain: number,
  hrBaseline: number | null,
  baselineValid: boolean,
  maxDeviation: number = PULSE_DETECTABILITY_CONFIG.MAX_BASELINE_DEVIATION_BPM
): BaselineConsistencyResult {
  // Skip if no valid baseline
  if (!baselineValid || hrBaseline === null || hrBaseline <= 0) {
    console.log(`⏭️ [${PULSE_VERDICT_IDS.BASELINE_CONSISTENCY}] Skipped - no valid baseline`);
    return {
      passed: true,
      hrTimeDomain,
      hrBaseline,
      baselineValid: false,
      deviation: 0,
      maxDeviation,
      reason: 'baseline_check_skipped_no_valid_baseline',
      logReason: 'hr_baseline_consistent'
    };
  }
  
  const deviation = Math.abs(hrTimeDomain - hrBaseline);
  const passed = deviation <= maxDeviation;
  
  if (!passed) {
    console.log(`🚫 [${PULSE_VERDICT_IDS.BASELINE_CONSISTENCY}] |HR(${hrTimeDomain.toFixed(0)}) - Baseline(${hrBaseline.toFixed(0)})| = ${deviation.toFixed(1)} > ${maxDeviation} - VIOLATION`);
    return {
      passed: false,
      hrTimeDomain,
      hrBaseline,
      baselineValid: true,
      deviation,
      maxDeviation,
      reason: `baseline_violation_|${hrTimeDomain.toFixed(0)}-${hrBaseline.toFixed(0)}|=${deviation.toFixed(1)}_>_${maxDeviation}`,
      logReason: 'hr_baseline_violation'
    };
  }
  
  console.log(`✅ [${PULSE_VERDICT_IDS.BASELINE_CONSISTENCY}] HR ${hrTimeDomain.toFixed(0)} ≈ Baseline ${hrBaseline.toFixed(0)} (±${deviation.toFixed(1)} bpm)`);
  return {
    passed: true,
    hrTimeDomain,
    hrBaseline,
    baselineValid: true,
    deviation,
    maxDeviation,
    reason: `baseline_consistent_|${hrTimeDomain.toFixed(0)}-${hrBaseline.toFixed(0)}|=${deviation.toFixed(1)}_<=_${maxDeviation}`,
    logReason: 'hr_baseline_consistent'
  };
}

// ═══════════════════════════════════════════════════════════════════════
// USER-VISIBLE RESULT LOGIC
// ═══════════════════════════════════════════════════════════════════════

/**
 * Display Logic
 * id: spectrasense.hr.display_logic
 * 
 * Rule:
 *   if: hr_suppressed == true
 *   then:
 *     - display: "HR unavailable"
 *     - message: "Reading could not be confirmed. Please try again."
 */
export function getDisplayLogic(hrSuppressed: boolean, finalHR: number | null): DisplayLogicResult {
  if (hrSuppressed || finalHR === null) {
    return {
      hrSuppressed: true,
      displayValue: null,
      userMessage: 'Reading could not be confirmed. Please try again.',
      reason: 'hr_suppressed_display_unavailable'
    };
  }
  
  return {
    hrSuppressed: false,
    displayValue: finalHR,
    userMessage: null,
    reason: 'hr_valid_for_display'
  };
}

// ═══════════════════════════════════════════════════════════════════════
// COMPLETE PIPELINE ORCHESTRATOR
// ═══════════════════════════════════════════════════════════════════════

/**
 * Run the complete Pulse Detectability Verdict Pipeline
 * 
 * PHASE 1: Gating → If pulse not proven, STOP (kills 25 bpm bug)
 * PHASE 2: Beat Counting → HR from discrete beats ONLY
 * PHASE 3: Physiological Bounds → 40-120 bpm hard limits
 * PHASE 4: Frequency Validation → FFT as sanity check
 * PHASE 5: Baseline Consistency → ±20 bpm from baseline
 * 
 * @param signal - The rPPG signal
 * @param fps - Frames per second
 * @param hrFFT - FFT-derived HR for validation (optional)
 * @param hrBaseline - Baseline HR (optional)
 * @param baselineValid - Whether baseline is valid
 */
export function runPulseVerdictPipeline(
  signal: number[],
  fps: number,
  hrFFT: number = 0,
  hrBaseline: number | null = null,
  baselineValid: boolean = false
): PulseVerdictPipelineResult {
  console.log('═══════════════════════════════════════════════════════════════════');
  console.log('🫀 [PULSE_VERDICT_PIPELINE] Starting comprehensive HR validation...');
  console.log('═══════════════════════════════════════════════════════════════════');
  
  // PHASE 1: GATING
  const gatingResult = checkPulseDetectabilityVerdict(signal, fps);
  
  if (!gatingResult.pulseDetectable) {
    console.log('🚫 [PULSE_VERDICT_PIPELINE] BLOCKED at Phase 1 - Pulse not detectable');
    return {
      gatingResult,
      beatCountingResult: null,
      physiologicalBoundsResult: null,
      frequencyValidationResult: null,
      baselineConsistencyResult: null,
      displayLogic: getDisplayLogic(true, null),
      finalHR: null,
      hrSuppressed: true,
      suppressionReason: gatingResult.reason,
      pipelinePhaseReached: 'gating'
    };
  }
  
  // PHASE 2: BEAT COUNTING
  const beatCountingResult = computeBeatCountingHR(signal, fps);
  
  // PHASE 3: PHYSIOLOGICAL BOUNDS
  const physiologicalBoundsResult = checkPhysiologicalBounds(beatCountingResult.hrTimeDomain);
  
  if (!physiologicalBoundsResult.passed) {
    console.log('🚫 [PULSE_VERDICT_PIPELINE] BLOCKED at Phase 3 - Outside physiological bounds');
    return {
      gatingResult,
      beatCountingResult,
      physiologicalBoundsResult,
      frequencyValidationResult: null,
      baselineConsistencyResult: null,
      displayLogic: getDisplayLogic(true, null),
      finalHR: null,
      hrSuppressed: true,
      suppressionReason: physiologicalBoundsResult.reason,
      pipelinePhaseReached: 'physiological_bounds'
    };
  }
  
  // PHASE 4: FREQUENCY VALIDATION (only if FFT provided)
  let frequencyValidationResult: FrequencyValidationResult | null = null;
  if (hrFFT > 0) {
    frequencyValidationResult = checkFrequencyValidation(beatCountingResult.hrTimeDomain, hrFFT);
    
    if (!frequencyValidationResult.passed) {
      console.log('🚫 [PULSE_VERDICT_PIPELINE] BLOCKED at Phase 4 - Frequency mismatch');
      return {
        gatingResult,
        beatCountingResult,
        physiologicalBoundsResult,
        frequencyValidationResult,
        baselineConsistencyResult: null,
        displayLogic: getDisplayLogic(true, null),
        finalHR: null,
        hrSuppressed: true,
        suppressionReason: frequencyValidationResult.reason,
        pipelinePhaseReached: 'frequency_validation'
      };
    }
  }
  
  // PHASE 5: BASELINE CONSISTENCY
  const baselineConsistencyResult = checkBaselineConsistency(
    beatCountingResult.hrTimeDomain,
    hrBaseline,
    baselineValid
  );
  
  if (!baselineConsistencyResult.passed) {
    console.log('🚫 [PULSE_VERDICT_PIPELINE] BLOCKED at Phase 5 - Baseline violation');
    return {
      gatingResult,
      beatCountingResult,
      physiologicalBoundsResult,
      frequencyValidationResult,
      baselineConsistencyResult,
      displayLogic: getDisplayLogic(true, null),
      finalHR: null,
      hrSuppressed: true,
      suppressionReason: baselineConsistencyResult.reason,
      pipelinePhaseReached: 'baseline_consistency'
    };
  }
  
  // ALL PHASES PASSED
  const finalHR = beatCountingResult.hrTimeDomain;
  console.log('═══════════════════════════════════════════════════════════════════');
  console.log(`✅ [PULSE_VERDICT_PIPELINE] COMPLETE - HR = ${finalHR.toFixed(1)} bpm`);
  console.log('═══════════════════════════════════════════════════════════════════');
  
  return {
    gatingResult,
    beatCountingResult,
    physiologicalBoundsResult,
    frequencyValidationResult,
    baselineConsistencyResult,
    displayLogic: getDisplayLogic(false, finalHR),
    finalHR,
    hrSuppressed: false,
    suppressionReason: null,
    pipelinePhaseReached: 'complete'
  };
}

// ═══════════════════════════════════════════════════════════════════════
// QA TWIN REGRESSION TESTS
// ═══════════════════════════════════════════════════════════════════════

/**
 * QA Twin: No Low HR Regression
 * id: qa.hr.no_low_hr_regression
 * 
 * Test:
 *   scenario: resting_subject
 *   assertion:
 *     - hr_output != 25
 *     - hr_output >= 40 OR hr_suppressed == true
 *   on_failure:
 *     - block_release
 */
export function qaValidateNoLowHRRegression(result: PulseVerdictPipelineResult): {
  passed: boolean;
  violations: string[];
} {
  const violations: string[] = [];
  
  // Assertion 1: hr_output != 25
  if (result.finalHR === 25) {
    violations.push('CRITICAL: HR output is exactly 25 bpm (envelope detection bug)');
  }
  
  // Assertion 2: hr_output >= 40 OR hr_suppressed == true
  if (result.finalHR !== null && result.finalHR < 40 && !result.hrSuppressed) {
    violations.push(`CRITICAL: HR ${result.finalHR} < 40 bpm but not suppressed`);
  }
  
  // Check for any HR in the 20-39 range (likely envelope detection)
  if (result.finalHR !== null && result.finalHR >= 20 && result.finalHR < 40) {
    violations.push(`WARNING: HR ${result.finalHR} in envelope detection range [20-39]`);
  }
  
  const passed = violations.length === 0;
  
  if (!passed) {
    console.log('❌ [QA_TWIN] No Low HR Regression test FAILED:');
    violations.forEach(v => console.log(`   - ${v}`));
    console.log('   🚫 BLOCK_RELEASE');
  } else {
    console.log('✅ [QA_TWIN] No Low HR Regression test PASSED');
  }
  
  return { passed, violations };
}
