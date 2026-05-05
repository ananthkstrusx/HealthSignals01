/**
 * PPG Validated Heart Rate Computation
 * HR is computed ONLY if strict conditions are met
 * 
 * HR may be computed ONLY if:
 * - SQI == VALID
 * - Motion state == LOW
 * - ≥30 seconds of stable signal
 * 
 * HR = median(IBI-derived HR), NOT mean
 */

import { PPGSQIResult } from './ppgSqiGate';

export interface HRValidationInput {
  sqiResult: PPGSQIResult;
  rrIntervalsMs: number[];
  signalDurationSeconds: number;
  motionState: 'low' | 'medium' | 'high';
}

export interface ValidatedHRResult {
  value: number | null;
  status: 'available' | 'unavailable';
  reason?: string;
  computationMethod: 'ibi_median' | 'none';
  rrCount: number;
  confidence: number;
}

// HR Validation Thresholds
const HR_THRESHOLDS = {
  MIN_SIGNAL_DURATION_SECONDS: 30,
  MIN_RR_COUNT: 20,
  MIN_HR_BPM: 35,
  MAX_HR_BPM: 190,
  // EMERGENCY STABILIZATION: Resting HR ceiling per specification
  // IF context == "resting" AND HR > 90: HR = NULL
  HR_RESTING_MAX: 90,
  CONFIDENCE_BASE: 0.85,
} as const;

/**
 * Compute validated Heart Rate from RR intervals
 * Returns null if validation criteria not met
 */
export function computeValidatedHR(input: HRValidationInput): ValidatedHRResult {
  const { sqiResult, rrIntervalsMs, signalDurationSeconds, motionState } = input;
  
  // Gate 1: SQI must be valid
  if (!sqiResult.isValid) {
    return {
      value: null,
      status: 'unavailable',
      reason: `SQI validation failed: ${sqiResult.failureReasons.join('; ')}`,
      computationMethod: 'none',
      rrCount: 0,
      confidence: 0,
    };
  }
  
  // Gate 2: Motion state must be LOW
  if (motionState !== 'low') {
    return {
      value: null,
      status: 'unavailable',
      reason: `Motion state "${motionState}" is not "low" - HR requires resting state`,
      computationMethod: 'none',
      rrCount: 0,
      confidence: 0,
    };
  }
  
  // Gate 3: Signal duration must be ≥30 seconds
  if (signalDurationSeconds < HR_THRESHOLDS.MIN_SIGNAL_DURATION_SECONDS) {
    return {
      value: null,
      status: 'unavailable',
      reason: `Signal duration ${signalDurationSeconds}s < ${HR_THRESHOLDS.MIN_SIGNAL_DURATION_SECONDS}s required`,
      computationMethod: 'none',
      rrCount: 0,
      confidence: 0,
    };
  }
  
  // Gate 4: Sufficient RR intervals
  if (!rrIntervalsMs || rrIntervalsMs.length < HR_THRESHOLDS.MIN_RR_COUNT) {
    return {
      value: null,
      status: 'unavailable',
      reason: `Only ${rrIntervalsMs?.length || 0} RR intervals < ${HR_THRESHOLDS.MIN_RR_COUNT} required`,
      computationMethod: 'none',
      rrCount: rrIntervalsMs?.length || 0,
      confidence: 0,
    };
  }
  
  // All gates passed - compute HR using median of IBI-derived HR
  const hrValues = rrIntervalsMs
    .filter(rr => rr > 0)
    .map(rr => 60000 / rr); // Convert RR in ms to HR in bpm
  
  // Filter physiologically plausible values
  const validHRs = hrValues.filter(
    hr => hr >= HR_THRESHOLDS.MIN_HR_BPM && hr <= HR_THRESHOLDS.MAX_HR_BPM
  );
  
  // EMERGENCY STABILIZATION: Resting HR Guard
  // IF context == "resting" (motionState == 'low') AND HR > 90: HR = NULL
  // HR must disappear under motion, not spike
  const computedMedian = validHRs.length > 0 
    ? [...validHRs].sort((a, b) => a - b)[Math.floor(validHRs.length / 2)]
    : 0;
    
  if (motionState === 'low' && computedMedian > HR_THRESHOLDS.HR_RESTING_MAX) {
    console.warn(`🚨 RESTING HR GUARD: ${Math.round(computedMedian)} bpm > ${HR_THRESHOLDS.HR_RESTING_MAX} bpm - likely motion artifact`);
    return {
      value: null,
      status: 'unavailable',
      reason: `Resting HR ${Math.round(computedMedian)} bpm exceeds ${HR_THRESHOLDS.HR_RESTING_MAX} bpm threshold - motion artifact suspected`,
      computationMethod: 'none',
      rrCount: validHRs.length,
      confidence: 0,
    };
  }
  
  if (validHRs.length < HR_THRESHOLDS.MIN_RR_COUNT / 2) {
    return {
      value: null,
      status: 'unavailable',
      reason: `Insufficient valid HR values after filtering (${validHRs.length})`,
      computationMethod: 'none',
      rrCount: rrIntervalsMs.length,
      confidence: 0,
    };
  }
  
  // Compute MEDIAN (not mean) per specification
  const sortedHRs = [...validHRs].sort((a, b) => a - b);
  const midIndex = Math.floor(sortedHRs.length / 2);
  const medianHR = sortedHRs.length % 2 === 0
    ? (sortedHRs[midIndex - 1] + sortedHRs[midIndex]) / 2
    : sortedHRs[midIndex];
  
  // Calculate confidence based on data quality
  const validRatio = validHRs.length / rrIntervalsMs.length;
  const snrBonus = Math.min(0.1, (sqiResult.snrDb - 10) * 0.01);
  const confidence = Math.min(1, HR_THRESHOLDS.CONFIDENCE_BASE * validRatio + snrBonus);
  
  console.log(`💓 Validated HR: ${Math.round(medianHR)} bpm (median of ${validHRs.length} IBI-derived values, confidence: ${confidence.toFixed(2)})`);
  
  return {
    value: Math.round(medianHR),
    status: 'available',
    computationMethod: 'ibi_median',
    rrCount: validHRs.length,
    confidence,
  };
}

/**
 * Convert motion index to motion state
 */
export function classifyMotionState(motionIndex: number): 'low' | 'medium' | 'high' {
  if (motionIndex <= 0.15) return 'low';
  if (motionIndex <= 0.4) return 'medium';
  return 'high';
}

/**
 * Get HR validation thresholds
 */
export function getHRThresholds() {
  return { ...HR_THRESHOLDS };
}
