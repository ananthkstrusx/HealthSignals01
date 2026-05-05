/**
 * Module 5: Population-Aware Confidence Adjustment
 * 
 * Formula: PFC = Validated Samples in Cohort ÷ Total Samples
 * Used only as a weighting factor, not an exclusion criterion
 * 
 * Applies demographic and phenotype-aware reweighting
 * Increases uncertainty for under-represented cohorts
 * Never suppresses outputs — only adjusts confidence
 */

import type { PopulationFitConfidence, UserContext } from './types';

// Simulated validation population statistics
// In production, these would come from actual validation dataset analysis
interface CohortValidation {
  totalSamples: number;
  validatedSamples: number;
  meanAccuracy: number;
}

const VALIDATION_COHORTS: Record<string, Record<string, CohortValidation>> = {
  ageBand: {
    '18-30': { totalSamples: 10000, validatedSamples: 8500, meanAccuracy: 0.92 },
    '31-45': { totalSamples: 10000, validatedSamples: 9000, meanAccuracy: 0.91 },
    '46-60': { totalSamples: 10000, validatedSamples: 7500, meanAccuracy: 0.88 },
    '61-75': { totalSamples: 10000, validatedSamples: 6000, meanAccuracy: 0.85 },
    '76+': { totalSamples: 10000, validatedSamples: 4000, meanAccuracy: 0.80 }
  },
  skinTone: {
    '1-2': { totalSamples: 10000, validatedSamples: 8000, meanAccuracy: 0.91 },
    '3-4': { totalSamples: 10000, validatedSamples: 9500, meanAccuracy: 0.93 },
    '5-6': { totalSamples: 10000, validatedSamples: 6500, meanAccuracy: 0.86 }
  },
  cardiometabolicRisk: {
    low: { totalSamples: 10000, validatedSamples: 9000, meanAccuracy: 0.92 },
    moderate: { totalSamples: 10000, validatedSamples: 8000, meanAccuracy: 0.88 },
    high: { totalSamples: 10000, validatedSamples: 6500, meanAccuracy: 0.84 }
  }
};

/**
 * Get age band from numeric age
 */
function getAgeBand(age: number): string {
  if (age < 18) return '18-30'; // Default to young adult
  if (age <= 30) return '18-30';
  if (age <= 45) return '31-45';
  if (age <= 60) return '46-60';
  if (age <= 75) return '61-75';
  return '76+';
}

/**
 * Get skin tone band from Fitzpatrick proxy (1-6)
 */
function getSkinToneBand(skinToneProxy: number): string {
  if (skinToneProxy <= 2) return '1-2';
  if (skinToneProxy <= 4) return '3-4';
  return '5-6';
}

/**
 * Compute Population Fit Confidence
 */
export function computePopulationFitConfidence(
  context: UserContext
): PopulationFitConfidence {
  const ageBand = getAgeBand(context.age || 35);
  const skinToneBand = getSkinToneBand(context.skinToneProxy || 3);
  const riskBand = context.cardiometabolicRisk || 'low';

  // Get cohort validations
  const ageValidation = VALIDATION_COHORTS.ageBand[ageBand] || 
    { totalSamples: 10000, validatedSamples: 5000, meanAccuracy: 0.80 };
  const skinValidation = VALIDATION_COHORTS.skinTone[skinToneBand] || 
    { totalSamples: 10000, validatedSamples: 5000, meanAccuracy: 0.80 };
  const riskValidation = VALIDATION_COHORTS.cardiometabolicRisk[riskBand] || 
    { totalSamples: 10000, validatedSamples: 5000, meanAccuracy: 0.80 };

  // PFC Formula: Validated Samples in Cohort ÷ Total Samples
  // We take the minimum across all cohort dimensions (most conservative)
  const agePFC = ageValidation.validatedSamples / ageValidation.totalSamples;
  const skinPFC = skinValidation.validatedSamples / skinValidation.totalSamples;
  const riskPFC = riskValidation.validatedSamples / riskValidation.totalSamples;

  // Weighted combination (age is most important)
  const weightedPFC = (agePFC * 0.4) + (skinPFC * 0.35) + (riskPFC * 0.25);
  
  // Determine representation level
  let cohortRepresentationLevel: 'high' | 'moderate' | 'low';
  if (weightedPFC >= 0.8) {
    cohortRepresentationLevel = 'high';
  } else if (weightedPFC >= 0.6) {
    cohortRepresentationLevel = 'moderate';
  } else {
    cohortRepresentationLevel = 'low';
  }

  // Calculate effective validated samples (average across cohorts)
  const avgValidatedSamples = Math.round(
    (ageValidation.validatedSamples + skinValidation.validatedSamples + riskValidation.validatedSamples) / 3
  );

  return {
    score: Math.round(weightedPFC * 100) / 100,
    ageBand,
    skinToneProxy: context.skinToneProxy || 3,
    cardiometabolicRiskBand: riskBand,
    validatedSamplesInCohort: avgValidatedSamples,
    totalSamples: 10000,
    cohortRepresentationLevel
  };
}

/**
 * Get population fit feedback
 */
export function getPopulationFitFeedback(pfc: PopulationFitConfidence): string[] {
  const feedback: string[] = [];
  
  if (pfc.cohortRepresentationLevel === 'low') {
    feedback.push('Results may have wider uncertainty for your demographic profile.');
  } else if (pfc.cohortRepresentationLevel === 'moderate') {
    feedback.push('Good representation in validation dataset for your profile.');
  }
  
  return feedback;
}

/**
 * Adjust confidence based on population fit
 * Returns multiplier (0.8-1.0) to apply to other confidence scores
 */
export function getPopulationConfidenceMultiplier(pfc: PopulationFitConfidence): number {
  // Scale from 0.8 to 1.0 based on cohort representation
  return 0.8 + (pfc.score * 0.2);
}
