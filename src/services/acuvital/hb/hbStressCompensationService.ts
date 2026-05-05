/**
 * AcuVital One — Hb Stress & Compensation Detection
 * 
 * Detects compensation phase: rising fatigue + stable/declining Hb.
 * Outputs: Stress Load Score (Low/Moderate/High) with value band,
 * Recovery Efficiency Score (Efficient/Delayed/Impaired) with value band.
 * 
 * AI Estimate – Not for Diagnostics
 */

import type {
  HbFeatureVector,
  FatigueIndexResult,
  HbTrendResult,
  HbStressLoadResult,
  HbRecoveryEfficiencyResult,
  StressLoadLevel,
  RecoveryEfficiency,
} from './hbTypes';

// ============================================================================
// STRESS LOAD SCORE
// ============================================================================

/**
 * Compute Stress Load Score (0-1 scale, banded ±0.1).
 * Based on HRV decline, elevated resting HR proxies, perfusion drop.
 */
export function computeStressLoad(
  features: HbFeatureVector,
  fatigueResult: FatigueIndexResult,
  trend: HbTrendResult
): HbStressLoadResult {
  // HRV stress indicator: low RMSSD = high stress
  const hrvStress = Math.max(0, Math.min(1, 1 - features.hrv.rmssd / 60));

  // Perfusion stress: low perfusion index = circulatory strain
  const perfusionStress = Math.max(0, Math.min(1, 1 - features.perfusion.perfusionIndex / 8));

  // Fatigue contribution (normalized 0-1)
  const fatigueNorm = fatigueResult.value / 100;

  // Trend penalty: declining trend adds stress
  const trendPenalty = trend.direction === 'Declining' ? 0.15 : 0;

  // Weighted composite
  const rawScore = hrvStress * 0.35
    + perfusionStress * 0.25
    + fatigueNorm * 0.25
    + trendPenalty
    + (features.hrv.lfHfRatio > 3 ? 0.1 : 0);

  const score = Math.max(0, Math.min(1, rawScore));

  // Band: ±0.1 absolute
  const bandMin = parseFloat(Math.max(0, score - 0.1).toFixed(2));
  const bandMax = parseFloat(Math.min(1, score + 0.1).toFixed(2));

  // Classification
  let classification: StressLoadLevel;
  if (score < 0.35) classification = 'Low';
  else if (score < 0.65) classification = 'Moderate';
  else classification = 'High';

  // Detect compensation phase
  const compensationPhaseDetected =
    fatigueNorm > 0.5 && trend.direction !== 'Improving' && hrvStress > 0.4;

  const contributingFactors: string[] = [];
  if (hrvStress > 0.5) contributingFactors.push('Low HRV (elevated sympathetic activity)');
  if (perfusionStress > 0.5) contributingFactors.push('Reduced peripheral perfusion');
  if (fatigueNorm > 0.5) contributingFactors.push('Elevated fatigue index');
  if (trendPenalty > 0) contributingFactors.push('Declining Hb trend');
  if (features.hrv.lfHfRatio > 3) contributingFactors.push('Elevated LF/HF ratio');

  return {
    classification,
    value: parseFloat(score.toFixed(2)),
    valueRange: { min: bandMin, max: bandMax },
    displayRange: `${bandMin}–${bandMax}`,
    confidence: Math.max(0.40, fatigueResult.confidence * 0.8),
    compensationPhaseDetected,
    contributingFactors,
  };
}

// ============================================================================
// RECOVERY EFFICIENCY SCORE
// ============================================================================

/**
 * Compute Recovery Efficiency Score (0-1 scale, banded ±0.1).
 */
export function computeRecoveryEfficiency(
  features: HbFeatureVector,
  fatigueResult: FatigueIndexResult
): HbRecoveryEfficiencyResult {
  // Recovery proxies (from available signals)
  const rsaContribution = features.cardioRespiratory.rsaStrength; // higher = better recovery
  const hrvContribution = Math.min(1, features.hrv.rmssd / 50);  // higher RMSSD = better
  const stabilityContribution = features.perfusion.peripheralStability;

  // Weighted composite
  const rawScore = rsaContribution * 0.35
    + hrvContribution * 0.35
    + stabilityContribution * 0.3;

  const score = Math.max(0, Math.min(1, rawScore));

  // Band: ±0.1 absolute
  const bandMin = parseFloat(Math.max(0, score - 0.1).toFixed(2));
  const bandMax = parseFloat(Math.min(1, score + 0.1).toFixed(2));

  // Classification
  let classification: RecoveryEfficiency;
  if (score >= 0.6) classification = 'Efficient';
  else if (score >= 0.3) classification = 'Delayed';
  else classification = 'Impaired';

  return {
    classification,
    value: parseFloat(score.toFixed(2)),
    valueRange: { min: bandMin, max: bandMax },
    displayRange: `${bandMin}–${bandMax}`,
    confidence: Math.max(0.35, fatigueResult.confidence * 0.7),
  };
}
