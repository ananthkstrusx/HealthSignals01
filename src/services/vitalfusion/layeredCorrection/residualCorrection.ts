/**
 * Layer 2: Residual Correction Logic
 * Apply learned correction weights or rules to adjust rPPG outputs
 */

import { BiomarkerValues, CorrectionDeltas, CorrectionWeights } from './types';

/**
 * Default correction weights (1.0 = full correction, 0.0 = no correction)
 * These can be tuned based on confidence and validation data
 */
export const DEFAULT_CORRECTION_WEIGHTS: CorrectionWeights = {
  HbA1c: 1.0, // Increased for 6% target correction
  Glucose: 1.0,
  Cholesterol: 0.9,
  Hemoglobin: 0.85,
  Bilirubin: 0.85, // Increased for 0.6 target correction
  Creatinine: 0.75,
  Urea: 0.75,
  Potassium: 0.7,
  Sodium: 0.7,
  Magnesium: 0.7,
  Calcium: 0.7,
  CRP: 0.8
};

/**
 * Apply correction weights to rPPG biomarker estimates using computed deltas
 * 
 * Example:
 * - rPPG: {"HbA1c": 4.0, "Cholesterol": 176, "Glucose": 104}
 * - Deltas: {"HbA1c": +2.0, "Cholesterol": +52, "Glucose": -16}
 * - Weights: {"HbA1c": 0.8, "Cholesterol": 0.9, "Glucose": 1.0}
 * - Output: {"HbA1c": 5.6, "Cholesterol": 222.8, "Glucose": 88.0}
 */
export function applyCorrection(
  rppgValues: BiomarkerValues,
  deltas: CorrectionDeltas,
  weights?: CorrectionWeights
): BiomarkerValues {
  const correctionWeights = weights || DEFAULT_CORRECTION_WEIGHTS;
  const corrected: BiomarkerValues = { ...rppgValues };
  
  // Apply weighted corrections
  for (const biomarker in deltas) {
    const rppgValue = rppgValues[biomarker];
    const delta = deltas[biomarker];
    const weight = correctionWeights[biomarker] || 1.0;
    
    if (rppgValue !== undefined && delta !== undefined) {
      corrected[biomarker] = rppgValue + (weight * delta);
    }
  }
  
  return corrected;
}

/**
 * Apply adaptive weight adjustment based on confidence
 */
export function adjustWeightByConfidence(
  baseWeight: number,
  confidenceScore: number
): number {
  // confidence: 0-1
  // High confidence (>0.8): use full weight
  // Medium confidence (0.5-0.8): reduce weight
  // Low confidence (<0.5): minimal correction
  
  if (confidenceScore > 0.8) return baseWeight;
  if (confidenceScore > 0.5) return baseWeight * 0.7;
  return baseWeight * 0.3;
}

/**
 * Store user-specific correction weights
 */
export async function storeWeightsForUser(
  userId: string,
  weights: CorrectionWeights
): Promise<void> {
  const key = `vitalfusion_weights_${userId}`;
  const { encryptedMedicalStorage } = await import('../../encryptedMedicalStorage');
  await encryptedMedicalStorage.setItem(key, {
    weights,
    timestamp: new Date().toISOString(),
    version: '1.0'
  }, 'calibration');
}

/**
 * Retrieve user-specific correction weights
 */
export function getWeightsForUser(userId: string): CorrectionWeights {
  const key = `vitalfusion_weights_${userId}`;
  const stored = localStorage.getItem(key);
  
  if (!stored) return DEFAULT_CORRECTION_WEIGHTS;
  
  const data = JSON.parse(stored);
  return { ...DEFAULT_CORRECTION_WEIGHTS, ...data.weights };
}

/**
 * Update weights based on validation performance
 */
export function updateWeightByPerformance(
  biomarker: string,
  currentWeight: number,
  rmse: number,
  targetRMSE: number = 0.15
): number {
  // If RMSE is below target, slightly increase weight (trust the correction more)
  // If RMSE is above target, decrease weight (trust the correction less)
  
  const ratio = rmse / targetRMSE;
  
  if (ratio < 0.8) {
    // Excellent performance: increase weight slightly
    return Math.min(1.0, currentWeight + 0.05);
  } else if (ratio > 1.2) {
    // Poor performance: decrease weight
    return Math.max(0.3, currentWeight - 0.1);
  }
  
  return currentWeight; // No change
}
