/**
 * Age & Risk-Aware HR Prior (MODULE 3)
 * Bayesian HR correction using demographic priors
 */

import type { AgePriorResult } from './types';
import { AGE_PRIOR_TABLE, RISK_FLAG_ADJUSTMENTS } from './types';

/**
 * Apply Bayesian HR correction using demographic priors
 * Addresses training bias toward low resting HRs in healthy datasets
 */
export function applyAgePriorCorrection(
  hrPeakCorrected: number,
  confidence: number,
  ageBand?: string,
  riskFlags?: string[]
): AgePriorResult {
  const effectiveAgeBand = ageBand || 'unknown';
  const effectiveRiskFlags = riskFlags || [];

  // Get base prior from age band
  const agePrior = AGE_PRIOR_TABLE[effectiveAgeBand] || AGE_PRIOR_TABLE['unknown'];
  let hrPrior = agePrior.baseHR;

  // Adjust prior for risk flags
  for (const flag of effectiveRiskFlags) {
    const adjustment = RISK_FLAG_ADJUSTMENTS[flag] || 0;
    hrPrior += adjustment;
  }

  // Determine alpha (measurement weight) based on confidence
  // Higher confidence = trust measurement more
  // Lower confidence = rely more on prior
  let alpha: number;
  if (confidence >= 0.8) {
    alpha = 0.85;
  } else if (confidence >= 0.6) {
    alpha = 0.80;
  } else if (confidence >= 0.4) {
    alpha = 0.75;
  } else {
    alpha = 0.70;
  }

  // Skip correction if confidence is too low
  if (confidence < 0.3) {
    return {
      hr_original: hrPeakCorrected,
      hr_corrected: hrPeakCorrected,
      hr_prior: hrPrior,
      alpha_weight: 1.0,
      age_band: effectiveAgeBand,
      risk_flags: effectiveRiskFlags,
      correction_magnitude: 0
    };
  }

  // Apply Bayesian correction
  // HR_final = α * HR_measured + (1 - α) * HR_prior
  const hrCorrected = alpha * hrPeakCorrected + (1 - alpha) * hrPrior;

  // Clamp to physiological bounds for age band
  const clampedHR = Math.max(
    agePrior.range[0],
    Math.min(agePrior.range[1], hrCorrected)
  );

  const correctionMagnitude = Math.abs(clampedHR - hrPeakCorrected);

  return {
    hr_original: hrPeakCorrected,
    hr_corrected: Math.round(clampedHR * 10) / 10,
    hr_prior: hrPrior,
    alpha_weight: alpha,
    age_band: effectiveAgeBand,
    risk_flags: effectiveRiskFlags,
    correction_magnitude: Math.round(correctionMagnitude * 10) / 10
  };
}

/**
 * Determine age band from age number
 */
export function getAgeBandFromAge(age: number): string {
  if (age < 30) return '0-30';
  if (age < 40) return '30-40';
  if (age < 50) return '40-50';
  if (age < 60) return '50-60';
  if (age < 70) return '60-70';
  if (age < 80) return '70-80';
  return '80+';
}

/**
 * Infer risk flags from health data
 */
export function inferRiskFlags(healthData?: {
  bloodPressure?: { systolic: number; diastolic: number };
  glucose?: number;
  hasCardiacHistory?: boolean;
  frailtySCore?: number;
  signalQuality?: number;
}): string[] {
  const flags: string[] = [];

  if (!healthData) return flags;

  // Hypertension check
  if (healthData.bloodPressure) {
    if (healthData.bloodPressure.systolic >= 140 || 
        healthData.bloodPressure.diastolic >= 90) {
      flags.push('hypertension');
    }
  }

  // Diabetes/pre-diabetes check
  if (healthData.glucose && healthData.glucose > 126) {
    flags.push('diabetes');
  }

  // Cardiac history
  if (healthData.hasCardiacHistory) {
    flags.push('cardiac_history');
  }

  // Frailty
  if (healthData.frailtySCore && healthData.frailtySCore > 0.6) {
    flags.push('frailty');
  }

  // Low perfusion (from signal quality)
  if (healthData.signalQuality && healthData.signalQuality < 0.4) {
    flags.push('low_perfusion');
  }

  return flags;
}
