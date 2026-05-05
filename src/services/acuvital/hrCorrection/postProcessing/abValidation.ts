/**
 * A/B Validation Service for HR Correction
 * Shadow mode comparison: baseline vs corrected HR
 */

import type { HRCorrectionLog } from './types';

export interface ABValidationResult {
  baseline_hr: number;
  corrected_hr: number;
  difference: number;
  age_band?: string;
  skin_tone?: string;
  country?: string;
  timestamp: number;
}

export interface ABValidationStats {
  total_samples: number;
  mae: number;
  mean_correction: number;
  sensitivity: number;
  specificity: number;
  by_age_band: Record<string, { count: number; mae: number; mean_correction: number }>;
  by_skin_tone: Record<string, { count: number; mae: number; mean_correction: number }>;
  by_country: Record<string, { count: number; mae: number; mean_correction: number }>;
  passes_acceptance: boolean;
  acceptance_details: {
    mae_threshold: number;
    mae_actual: number;
    bias_increase_detected: boolean;
  };
}

// Validation results buffer
const validationBuffer: ABValidationResult[] = [];
const MAX_VALIDATION_BUFFER = 5000;

// Acceptance thresholds
const MAE_THRESHOLD = 3; // bpm
const SENSITIVITY_THRESHOLD = 0.85;
const SPECIFICITY_THRESHOLD = 0.85;

/**
 * Record an A/B validation result
 */
export function recordABValidation(
  baselineHR: number,
  correctedHR: number,
  demographics?: {
    age_band?: string;
    skin_tone?: string;
    country?: string;
  }
): void {
  const result: ABValidationResult = {
    baseline_hr: baselineHR,
    corrected_hr: correctedHR,
    difference: correctedHR - baselineHR,
    age_band: demographics?.age_band,
    skin_tone: demographics?.skin_tone,
    country: demographics?.country,
    timestamp: Date.now()
  };

  validationBuffer.push(result);

  // Trim buffer
  while (validationBuffer.length > MAX_VALIDATION_BUFFER) {
    validationBuffer.shift();
  }
}

/**
 * Get A/B validation statistics
 */
export function getABValidationStats(): ABValidationStats {
  if (validationBuffer.length === 0) {
    return {
      total_samples: 0,
      mae: 0,
      mean_correction: 0,
      sensitivity: 0,
      specificity: 0,
      by_age_band: {},
      by_skin_tone: {},
      by_country: {},
      passes_acceptance: false,
      acceptance_details: {
        mae_threshold: MAE_THRESHOLD,
        mae_actual: 0,
        bias_increase_detected: false
      }
    };
  }

  // Calculate overall stats
  let totalAbsDiff = 0;
  let totalDiff = 0;
  let truePositives = 0;
  let trueNegatives = 0;
  let falsePositives = 0;
  let falseNegatives = 0;

  const byAgeBand: Record<string, { count: number; total_diff: number; total_abs_diff: number }> = {};
  const bySkinTone: Record<string, { count: number; total_diff: number; total_abs_diff: number }> = {};
  const byCountry: Record<string, { count: number; total_diff: number; total_abs_diff: number }> = {};

  for (const result of validationBuffer) {
    const absDiff = Math.abs(result.difference);
    totalAbsDiff += absDiff;
    totalDiff += result.difference;

    // Sensitivity/specificity calculation
    // Assume correction is "positive" when HR is boosted for underestimation
    const wasUnderestimated = result.baseline_hr < 65;
    const wasCorrected = result.difference > 3;

    if (wasUnderestimated && wasCorrected) truePositives++;
    else if (!wasUnderestimated && !wasCorrected) trueNegatives++;
    else if (!wasUnderestimated && wasCorrected) falsePositives++;
    else if (wasUnderestimated && !wasCorrected) falseNegatives++;

    // Aggregate by demographics
    if (result.age_band) {
      if (!byAgeBand[result.age_band]) {
        byAgeBand[result.age_band] = { count: 0, total_diff: 0, total_abs_diff: 0 };
      }
      byAgeBand[result.age_band].count++;
      byAgeBand[result.age_band].total_diff += result.difference;
      byAgeBand[result.age_band].total_abs_diff += absDiff;
    }

    if (result.skin_tone) {
      if (!bySkinTone[result.skin_tone]) {
        bySkinTone[result.skin_tone] = { count: 0, total_diff: 0, total_abs_diff: 0 };
      }
      bySkinTone[result.skin_tone].count++;
      bySkinTone[result.skin_tone].total_diff += result.difference;
      bySkinTone[result.skin_tone].total_abs_diff += absDiff;
    }

    if (result.country) {
      if (!byCountry[result.country]) {
        byCountry[result.country] = { count: 0, total_diff: 0, total_abs_diff: 0 };
      }
      byCountry[result.country].count++;
      byCountry[result.country].total_diff += result.difference;
      byCountry[result.country].total_abs_diff += absDiff;
    }
  }

  const n = validationBuffer.length;
  const mae = totalAbsDiff / n;
  const meanCorrection = totalDiff / n;
  const sensitivity = truePositives + falseNegatives > 0 
    ? truePositives / (truePositives + falseNegatives) 
    : 0;
  const specificity = trueNegatives + falsePositives > 0 
    ? trueNegatives / (trueNegatives + falsePositives) 
    : 0;

  // Check for subgroup bias increase
  let biasIncreaseDetected = false;
  const formatSubgroup = (data: Record<string, { count: number; total_diff: number; total_abs_diff: number }>) => {
    const result: Record<string, { count: number; mae: number; mean_correction: number }> = {};
    for (const [key, val] of Object.entries(data)) {
      const subgroupMae = val.total_abs_diff / val.count;
      const subgroupMean = val.total_diff / val.count;
      result[key] = {
        count: val.count,
        mae: Math.round(subgroupMae * 10) / 10,
        mean_correction: Math.round(subgroupMean * 10) / 10
      };
      // Check for excessive subgroup MAE
      if (subgroupMae > mae * 1.5) {
        biasIncreaseDetected = true;
      }
    }
    return result;
  };

  const passesAcceptance = mae <= MAE_THRESHOLD && 
                           sensitivity >= SENSITIVITY_THRESHOLD && 
                           specificity >= SPECIFICITY_THRESHOLD &&
                           !biasIncreaseDetected;

  return {
    total_samples: n,
    mae: Math.round(mae * 100) / 100,
    mean_correction: Math.round(meanCorrection * 100) / 100,
    sensitivity: Math.round(sensitivity * 100) / 100,
    specificity: Math.round(specificity * 100) / 100,
    by_age_band: formatSubgroup(byAgeBand),
    by_skin_tone: formatSubgroup(bySkinTone),
    by_country: formatSubgroup(byCountry),
    passes_acceptance: passesAcceptance,
    acceptance_details: {
      mae_threshold: MAE_THRESHOLD,
      mae_actual: Math.round(mae * 100) / 100,
      bias_increase_detected: biasIncreaseDetected
    }
  };
}

/**
 * Clear validation buffer
 */
export function clearABValidation(): void {
  validationBuffer.length = 0;
}

/**
 * Get raw validation results
 */
export function getABValidationResults(): ABValidationResult[] {
  return [...validationBuffer];
}
