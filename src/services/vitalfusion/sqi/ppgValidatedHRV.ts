/**
 * PPG Validated HRV (RMSSD) Computation
 * HRV (RMSSD) is valid ONLY if strict conditions are met
 * 
 * HRV (RMSSD) is valid ONLY if:
 * - SQI == VALID
 * - ≥60 seconds clean RR intervals
 * - RR unit == milliseconds
 * - RR outliers removed (±20% from median)
 * 
 * IF HRV < 10 ms OR HRV > 150 ms: HRV = NULL
 */

import { PPGSQIResult } from './ppgSqiGate';

export interface HRVValidationInput {
  sqiResult: PPGSQIResult;
  rrIntervalsMs: number[];
  signalDurationSeconds: number;
}

export interface ValidatedHRVResult {
  rmssd: number | null;
  status: 'available' | 'unavailable';
  reason?: string;
  intervalsUsed: number;
  outliersRemoved: number;
  confidence: number;
}

// HRV Validation Thresholds
// EMERGENCY STABILIZATION: HRV >= 150 ms is INVALID (values like 200ms must NEVER appear)
const HRV_THRESHOLDS = {
  MIN_SIGNAL_DURATION_SECONDS: 60,
  MIN_RR_COUNT: 45,
  OUTLIER_PERCENT: 0.20, // ±20% from median
  MIN_RMSSD_MS: 10,
  MAX_RMSSD_MS: 149,  // CHANGED: Using 149 as max so >= 150 is blocked
  CONFIDENCE_BASE: 0.80,
} as const;

/**
 * Compute validated HRV (RMSSD) from RR intervals
 * Returns null if validation criteria not met
 */
export function computeValidatedHRV(input: HRVValidationInput): ValidatedHRVResult {
  const { sqiResult, rrIntervalsMs, signalDurationSeconds } = input;
  
  // Gate 1: SQI must be valid
  if (!sqiResult.isValid) {
    return {
      rmssd: null,
      status: 'unavailable',
      reason: `SQI validation failed: ${sqiResult.failureReasons.join('; ')}`,
      intervalsUsed: 0,
      outliersRemoved: 0,
      confidence: 0,
    };
  }
  
  // Gate 2: Signal duration must be ≥60 seconds for HRV
  if (signalDurationSeconds < HRV_THRESHOLDS.MIN_SIGNAL_DURATION_SECONDS) {
    return {
      rmssd: null,
      status: 'unavailable',
      reason: `Signal duration ${signalDurationSeconds}s < ${HRV_THRESHOLDS.MIN_SIGNAL_DURATION_SECONDS}s required for HRV`,
      intervalsUsed: 0,
      outliersRemoved: 0,
      confidence: 0,
    };
  }
  
  // Gate 3: Sufficient RR intervals
  if (!rrIntervalsMs || rrIntervalsMs.length < HRV_THRESHOLDS.MIN_RR_COUNT) {
    return {
      rmssd: null,
      status: 'unavailable',
      reason: `Only ${rrIntervalsMs?.length || 0} RR intervals < ${HRV_THRESHOLDS.MIN_RR_COUNT} required for HRV`,
      intervalsUsed: rrIntervalsMs?.length || 0,
      outliersRemoved: 0,
      confidence: 0,
    };
  }
  
  // Remove outliers: ±20% from median
  const sortedRR = [...rrIntervalsMs].filter(rr => rr > 0).sort((a, b) => a - b);
  const medianRR = sortedRR[Math.floor(sortedRR.length / 2)];
  const lowerBound = medianRR * (1 - HRV_THRESHOLDS.OUTLIER_PERCENT);
  const upperBound = medianRR * (1 + HRV_THRESHOLDS.OUTLIER_PERCENT);
  
  const cleanRR = sortedRR.filter(rr => rr >= lowerBound && rr <= upperBound);
  const outliersRemoved = sortedRR.length - cleanRR.length;
  
  if (cleanRR.length < HRV_THRESHOLDS.MIN_RR_COUNT / 2) {
    return {
      rmssd: null,
      status: 'unavailable',
      reason: `Only ${cleanRR.length} RR intervals after outlier removal`,
      intervalsUsed: cleanRR.length,
      outliersRemoved,
      confidence: 0,
    };
  }
  
  // Compute RMSSD: Root Mean Square of Successive Differences
  const successiveDiffs: number[] = [];
  for (let i = 1; i < cleanRR.length; i++) {
    const diff = cleanRR[i] - cleanRR[i - 1];
    successiveDiffs.push(diff * diff);
  }
  
  if (successiveDiffs.length === 0) {
    return {
      rmssd: null,
      status: 'unavailable',
      reason: 'Unable to compute successive differences',
      intervalsUsed: cleanRR.length,
      outliersRemoved,
      confidence: 0,
    };
  }
  
  const meanSquaredDiff = successiveDiffs.reduce((a, b) => a + b, 0) / successiveDiffs.length;
  const rmssd = Math.sqrt(meanSquaredDiff);
  
  // Gate 4: RMSSD must be within physiological range
  // EMERGENCY STABILIZATION: HRV values like 200 ms are INVALID and must NEVER appear
  if (rmssd < HRV_THRESHOLDS.MIN_RMSSD_MS) {
    return {
      rmssd: null,
      status: 'unavailable',
      reason: `RMSSD ${rmssd.toFixed(1)} ms below ${HRV_THRESHOLDS.MIN_RMSSD_MS} ms minimum - physiologically implausible`,
      intervalsUsed: cleanRR.length,
      outliersRemoved,
      confidence: 0,
    };
  }
  
  // HARD BLOCK: HRV >= 150 ms (values like 200ms are artifacts)
  if (rmssd > HRV_THRESHOLDS.MAX_RMSSD_MS) {
    console.warn(`🚨 HRV HARD BLOCK: ${rmssd.toFixed(1)} ms > ${HRV_THRESHOLDS.MAX_RMSSD_MS} ms ceiling - INVALID artifact value`);
    return {
      rmssd: null,
      status: 'unavailable',
      reason: `RMSSD ${rmssd.toFixed(1)} ms exceeds ${HRV_THRESHOLDS.MAX_RMSSD_MS} ms ceiling - physiologically implausible (artifact)`,
      intervalsUsed: cleanRR.length,
      outliersRemoved,
      confidence: 0,
    };
  }
  
  // Calculate confidence based on data quality
  const validRatio = cleanRR.length / rrIntervalsMs.length;
  const snrBonus = Math.min(0.1, (sqiResult.snrDb - 10) * 0.01);
  const durationBonus = Math.min(0.05, (signalDurationSeconds - 60) * 0.001);
  const confidence = Math.min(1, HRV_THRESHOLDS.CONFIDENCE_BASE * validRatio + snrBonus + durationBonus);
  
  console.log(`💗 Validated HRV RMSSD: ${rmssd.toFixed(1)} ms (${cleanRR.length} intervals, ${outliersRemoved} outliers removed, confidence: ${confidence.toFixed(2)})`);
  
  return {
    rmssd: Number(rmssd.toFixed(1)),
    status: 'available',
    intervalsUsed: cleanRR.length,
    outliersRemoved,
    confidence,
  };
}

/**
 * Get HRV validation thresholds
 */
export function getHRVThresholds() {
  return { ...HRV_THRESHOLDS };
}
