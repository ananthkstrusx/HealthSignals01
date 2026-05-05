/**
 * VitalFusion AI - Truth-Only Mode Gate
 * NO PROOF → NO VALUE
 * 
 * This service is AUTHORITATIVE and overrides all other validation.
 * A physiological value is PROVEN only if ALL conditions are met:
 * 1. Raw signal trace exists for the full measurement window
 * 2. SQI == VALID
 * 3. Motion == LOW
 * 4. Measurement window ≥ domain minimum
 * 5. Confidence ≥ threshold
 * 6. Measurement occurred in the current window (no reuse)
 */

import {
  ProofStatus,
  TruthOnlyValue,
  TruthOnlyVitals,
  MotionLevel,
  HRProofInput,
  SpO2ProofInput,
  HRVProofInput,
  HydrationProofInput,
  UNDEFINED_DISPLAY_TEXT,
  TRUTH_ONLY_THRESHOLDS,
} from '@/types/truthOnlyMode';

// Global Truth-Only Mode flag
let truthOnlyModeEnabled = true;

export function setTruthOnlyModeEnabled(enabled: boolean): void {
  truthOnlyModeEnabled = enabled;
  console.log(`🔒 TRUTH-ONLY MODE: ${enabled ? 'ENABLED' : 'DISABLED'}`);
}

export function isTruthOnlyModeEnabled(): boolean {
  return truthOnlyModeEnabled;
}

/**
 * PROOF OF MEASUREMENT (Mandatory per specification Section A)
 */
function proofOfMeasurement(input: {
  hasRawSignal: boolean;
  sqiValid: boolean;
  motionLevel: MotionLevel;
  measurementWindowSeconds: number;
  minimumWindowSeconds: number;
  confidence: number;
  confidenceThreshold: number;
  measurementTimestamp: number;
  currentWindowStart: number;
}): { isProven: boolean; failedConditions: string[] } {
  const failedConditions: string[] = [];

  if (!input.hasRawSignal) {
    failedConditions.push('Raw signal trace missing');
  }
  if (!input.sqiValid) {
    failedConditions.push('SQI != VALID');
  }
  if (input.motionLevel !== 'low') {
    failedConditions.push(`Motion != LOW (was: ${input.motionLevel})`);
  }
  if (input.measurementWindowSeconds < input.minimumWindowSeconds) {
    failedConditions.push(
      `Window ${input.measurementWindowSeconds}s < minimum ${input.minimumWindowSeconds}s`
    );
  }
  if (input.confidence < input.confidenceThreshold) {
    failedConditions.push(
      `Confidence ${(input.confidence * 100).toFixed(1)}% < threshold ${(input.confidenceThreshold * 100).toFixed(1)}%`
    );
  }
  if (input.measurementTimestamp < input.currentWindowStart) {
    failedConditions.push('Measurement not in current window (no reuse)');
  }

  return {
    isProven: failedConditions.length === 0,
    failedConditions,
  };
}

/**
 * Create UNDEFINED result helper
 */
function createUndefinedResult<T>(failedConditions: string[] = []): TruthOnlyValue<T> {
  return {
    status: 'undefined',
    value: null,
    proof: null,
    displayText: UNDEFINED_DISPLAY_TEXT,
    timestamp: new Date().toISOString(),
    failedConditions,
  };
}

/**
 * HR Truth-Only (per specification section C)
 * 
 * Requirements:
 * - SQI == VALID
 * - Motion == LOW
 * - Continuous clean signal ≥ 30 seconds
 * - RR-interval derived
 * - Median HR over the window
 * 
 * HR must disappear under motion.
 * HR must never spike to fill silence.
 */
export function validateHRTruthOnly(input: HRProofInput): TruthOnlyValue<number> {
  if (!truthOnlyModeEnabled) {
    // Legacy mode - return value without strict validation
    return {
      status: input.medianHR !== null ? 'proven' : 'undefined',
      value: input.medianHR,
      proof: null,
      displayText: input.medianHR !== null ? `${Math.round(input.medianHR)} bpm` : UNDEFINED_DISPLAY_TEXT,
      timestamp: new Date().toISOString(),
    };
  }

  const proof = proofOfMeasurement({
    hasRawSignal: input.hasRawSignal,
    sqiValid: input.sqiValid,
    motionLevel: input.motionLevel,
    measurementWindowSeconds: input.measurementWindowSeconds,
    minimumWindowSeconds: TRUTH_ONLY_THRESHOLDS.HR_MIN_WINDOW_SECONDS,
    confidence: input.confidence,
    confidenceThreshold: TRUTH_ONLY_THRESHOLDS.CONFIDENCE_THRESHOLD,
    measurementTimestamp: input.measurementTimestamp,
    currentWindowStart: input.currentWindowStart,
  });

  // Additional HR-specific checks
  if (!input.rrIntervalDerived) {
    proof.failedConditions.push('RR-interval not derived');
  }

  if (input.medianHR === null || input.medianHR === undefined) {
    proof.failedConditions.push('Median HR not computed');
  }

  if (proof.failedConditions.length > 0) {
    console.warn('⛔ HR UNDEFINED:', proof.failedConditions.join(', '));
    return createUndefinedResult(proof.failedConditions);
  }

  return {
    status: 'proven',
    value: input.medianHR!,
    proof: {
      hasRawSignal: input.hasRawSignal,
      sqiValid: input.sqiValid,
      motionLow: input.motionLevel === 'low',
      measurementWindowSeconds: input.measurementWindowSeconds,
      minimumWindowSeconds: TRUTH_ONLY_THRESHOLDS.HR_MIN_WINDOW_SECONDS,
      confidence: input.confidence,
      confidenceThreshold: TRUTH_ONLY_THRESHOLDS.CONFIDENCE_THRESHOLD,
      measurementInCurrentWindow: input.measurementTimestamp >= input.currentWindowStart,
    },
    displayText: `${Math.round(input.medianHR!)} bpm`,
    timestamp: new Date().toISOString(),
  };
}

/**
 * SpO2 Truth-Only (per specification section D)
 * 
 * Requirements:
 * - SQI == VALID
 * - Motion == LOW
 * - Valid red & IR AC/DC components
 * - Physiological ratio bounds satisfied
 * 
 * SpO2 must never:
 * - Default to 85
 * - Normalize into range
 * - Appear when channels are weak
 */
export function validateSpO2TruthOnly(input: SpO2ProofInput): TruthOnlyValue<number> {
  if (!truthOnlyModeEnabled) {
    return {
      status: input.spo2Value !== null ? 'proven' : 'undefined',
      value: input.spo2Value,
      proof: null,
      displayText: input.spo2Value !== null ? `${Math.round(input.spo2Value)}%` : UNDEFINED_DISPLAY_TEXT,
      timestamp: new Date().toISOString(),
    };
  }

  const proof = proofOfMeasurement({
    hasRawSignal: input.hasRawSignal,
    sqiValid: input.sqiValid,
    motionLevel: input.motionLevel,
    measurementWindowSeconds: input.measurementWindowSeconds,
    minimumWindowSeconds: TRUTH_ONLY_THRESHOLDS.SPO2_MIN_WINDOW_SECONDS,
    confidence: input.confidence,
    confidenceThreshold: TRUTH_ONLY_THRESHOLDS.CONFIDENCE_THRESHOLD,
    measurementTimestamp: input.measurementTimestamp,
    currentWindowStart: input.currentWindowStart,
  });

  // Additional SpO2-specific checks
  if (!input.hasValidRedIRChannels) {
    proof.failedConditions.push('Red/IR channels weak or invalid');
  }

  if (!input.physiologicalRatioBoundsValid) {
    proof.failedConditions.push('Physiological ratio bounds not satisfied');
  }

  if (input.spo2Value === null || input.spo2Value === undefined) {
    proof.failedConditions.push('SpO2 value not computed');
  }

  if (proof.failedConditions.length > 0) {
    console.warn('⛔ SpO2 UNDEFINED:', proof.failedConditions.join(', '));
    return createUndefinedResult(proof.failedConditions);
  }

  return {
    status: 'proven',
    value: input.spo2Value!,
    proof: {
      hasRawSignal: input.hasRawSignal,
      sqiValid: input.sqiValid,
      motionLow: input.motionLevel === 'low',
      measurementWindowSeconds: input.measurementWindowSeconds,
      minimumWindowSeconds: TRUTH_ONLY_THRESHOLDS.SPO2_MIN_WINDOW_SECONDS,
      confidence: input.confidence,
      confidenceThreshold: TRUTH_ONLY_THRESHOLDS.CONFIDENCE_THRESHOLD,
      measurementInCurrentWindow: input.measurementTimestamp >= input.currentWindowStart,
    },
    displayText: `${Math.round(input.spo2Value!)}%`,
    timestamp: new Date().toISOString(),
  };
}

/**
 * HRV Truth-Only (per specification section E)
 * 
 * Requirements:
 * - HR == PROVEN (dependency)
 * - ≥ 60 seconds clean RR intervals
 * - Units validated
 * - Outliers removed
 */
export function validateHRVTruthOnly(input: HRVProofInput): TruthOnlyValue<number> {
  if (!truthOnlyModeEnabled) {
    return {
      status: input.hrvValue !== null ? 'proven' : 'undefined',
      value: input.hrvValue,
      proof: null,
      displayText: input.hrvValue !== null ? `${input.hrvValue.toFixed(1)} ms` : UNDEFINED_DISPLAY_TEXT,
      timestamp: new Date().toISOString(),
    };
  }

  // HRV depends on HR being proven
  if (!input.hrIsProven) {
    console.warn('⛔ HRV UNDEFINED: HR not proven (dependency failed)');
    return createUndefinedResult(['HR not proven (dependency)']);
  }

  const proof = proofOfMeasurement({
    hasRawSignal: input.hasRawSignal,
    sqiValid: input.sqiValid,
    motionLevel: input.motionLevel,
    measurementWindowSeconds: input.measurementWindowSeconds,
    minimumWindowSeconds: TRUTH_ONLY_THRESHOLDS.HRV_MIN_WINDOW_SECONDS,
    confidence: input.confidence,
    confidenceThreshold: TRUTH_ONLY_THRESHOLDS.CONFIDENCE_THRESHOLD,
    measurementTimestamp: input.measurementTimestamp,
    currentWindowStart: input.currentWindowStart,
  });

  // Additional HRV-specific checks
  if (input.cleanRRIntervalCount < TRUTH_ONLY_THRESHOLDS.MIN_CLEAN_RR_INTERVALS) {
    proof.failedConditions.push(
      `Clean RR intervals ${input.cleanRRIntervalCount} < minimum ${TRUTH_ONLY_THRESHOLDS.MIN_CLEAN_RR_INTERVALS}`
    );
  }

  if (!input.unitsValidated) {
    proof.failedConditions.push('Units not validated');
  }

  if (!input.outliersRemoved) {
    proof.failedConditions.push('Outliers not removed');
  }

  if (input.hrvValue === null || input.hrvValue === undefined) {
    proof.failedConditions.push('HRV value not computed');
  }

  if (proof.failedConditions.length > 0) {
    console.warn('⛔ HRV UNDEFINED:', proof.failedConditions.join(', '));
    return createUndefinedResult(proof.failedConditions);
  }

  return {
    status: 'proven',
    value: input.hrvValue!,
    proof: {
      hasRawSignal: input.hasRawSignal,
      sqiValid: input.sqiValid,
      motionLow: input.motionLevel === 'low',
      measurementWindowSeconds: input.measurementWindowSeconds,
      minimumWindowSeconds: TRUTH_ONLY_THRESHOLDS.HRV_MIN_WINDOW_SECONDS,
      confidence: input.confidence,
      confidenceThreshold: TRUTH_ONLY_THRESHOLDS.CONFIDENCE_THRESHOLD,
      measurementInCurrentWindow: input.measurementTimestamp >= input.currentWindowStart,
    },
    displayText: `${input.hrvValue!.toFixed(1)} ms`,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Hydration Truth-Only (per specification section F)
 * 
 * Hydration is not a primary signal.
 * Hydration exists only if ALL upstream physiology is PROVEN:
 * - HR == PROVEN
 * - SpO2 == PROVEN
 * - HRV == PROVEN (optional but recommended)
 * 
 * Hydration must never:
 * - Backfill
 * - Default (e.g., 55%)
 * - Estimate from partial inputs
 * - Persist after upstream silence
 */
export function validateHydrationTruthOnly(
  hr: TruthOnlyValue<number>,
  spo2: TruthOnlyValue<number>,
  hrv: TruthOnlyValue<number>,
  hydrationValue: number | null
): TruthOnlyValue<number> {
  if (!truthOnlyModeEnabled) {
    return {
      status: hydrationValue !== null ? 'proven' : 'undefined',
      value: hydrationValue,
      proof: null,
      displayText: hydrationValue !== null ? `${Math.round(hydrationValue)}%` : UNDEFINED_DISPLAY_TEXT,
      timestamp: new Date().toISOString(),
    };
  }

  const failedConditions: string[] = [];

  // Check upstream dependencies
  if (hr.status !== 'proven') {
    failedConditions.push('HR not proven');
  }
  if (spo2.status !== 'proven') {
    failedConditions.push('SpO2 not proven');
  }
  // HRV is recommended but may be optional depending on requirements
  if (hrv.status !== 'proven') {
    failedConditions.push('HRV not proven');
  }

  if (hydrationValue === null || hydrationValue === undefined) {
    failedConditions.push('Hydration value not computed');
  }

  if (failedConditions.length > 0) {
    console.warn('⛔ Hydration UNDEFINED:', failedConditions.join(', '));
    return createUndefinedResult(failedConditions);
  }

  return {
    status: 'proven',
    value: hydrationValue!,
    proof: null, // Hydration is derived, not directly measured
    displayText: `${Math.round(hydrationValue!)}%`,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Process a complete stateless measurement window
 * TEMPORAL STATELESSNESS (Section G):
 * - No carry-forward
 * - No memory of prior values
 * - No decay curves
 * - No grace periods
 * - New window → new proof required
 */
export function processStatelessWindow(input: {
  hr: HRProofInput;
  spo2: SpO2ProofInput;
  hrv: Omit<HRVProofInput, 'hrIsProven'>;
  hydrationValue: number | null;
}): TruthOnlyVitals {
  // Each window is completely independent - no access to previous values
  const hr = validateHRTruthOnly(input.hr);
  const spo2 = validateSpO2TruthOnly(input.spo2);
  const hrv = validateHRVTruthOnly({
    ...input.hrv,
    hrIsProven: hr.status === 'proven',
  });
  const hydration = validateHydrationTruthOnly(hr, spo2, hrv, input.hydrationValue);

  return { hr, spo2, hrv, hydration };
}

/**
 * Quick check if a value should be suppressed in Truth-Only Mode
 */
export function shouldSuppressInTruthOnlyMode(
  confidence: number,
  sqiValid: boolean,
  motionLevel: MotionLevel
): boolean {
  if (!truthOnlyModeEnabled) {
    return false;
  }

  return (
    confidence < TRUTH_ONLY_THRESHOLDS.CONFIDENCE_THRESHOLD ||
    !sqiValid ||
    motionLevel !== 'low'
  );
}

/**
 * DETERMINISM & REPEATABILITY (Section I)
 * For identical raw signals: output(t1) == output(t2)
 * For noisy/interrupted signals: output = UNDEFINED
 * Noise must cause silence, not variability.
 */
export function assertDeterminism(
  output1: TruthOnlyVitals,
  output2: TruthOnlyVitals
): boolean {
  const compare = <T>(v1: TruthOnlyValue<T>, v2: TruthOnlyValue<T>): boolean => {
    if (v1.status !== v2.status) return false;
    if (v1.status === 'undefined') return true; // Both undefined is deterministic
    return v1.value === v2.value;
  };

  return (
    compare(output1.hr, output2.hr) &&
    compare(output1.spo2, output2.spo2) &&
    compare(output1.hrv, output2.hrv) &&
    compare(output1.hydration, output2.hydration)
  );
}
