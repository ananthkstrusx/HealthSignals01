/**
 * PSL: Risk Engine
 * 
 * Maps percentiles to risk levels using config-defined bands.
 * Multi-signal fusion with config-driven weights.
 * Confidence downgrade when below threshold.
 */

import type { PSLConfig, RiskLevel, RiskResult, PercentileResult, ConfidenceResult } from './types';

/**
 * Map a single percentile to a risk level using config bands.
 */
export function percentileToRisk(percentile: number, config: PSLConfig): RiskLevel {
  const b = config.riskBands;
  if (percentile > b.low) return 'low';
  if (percentile > b.moderate) return 'moderate';
  if (percentile > b.elevated) return 'elevated';
  return 'high';
}

/**
 * Compute composite risk from multiple percentile results.
 */
export function computeRisk(
  percentiles: PercentileResult[],
  confidence: ConfidenceResult,
  config: PSLConfig
): RiskResult {
  const pctMap: Record<string, number> = {};
  for (const p of percentiles) {
    pctMap[p.metric] = p.percentile;
  }

  // Multi-signal fusion score
  const w = config.riskFusionWeights;
  const hrPct = pctMap['heartRate'] ?? 50;
  const hrvPct = pctMap['hrv'] ?? 50;
  const circadian = 50; // Placeholder — circadian data not yet in pipeline
  const activity = 50;  // Placeholder — activity data not yet in pipeline

  const fusionScore =
    w.hr_pct * hrPct +
    w.hrv_inv_pct * (100 - hrvPct) + // Inverted: low HRV = high risk
    w.circadian * circadian +
    w.activity * activity;

  let level = percentileToRisk(fusionScore, config);

  // Confidence downgrade: if confidence below soft threshold, can't assert high risk
  const confidenceAdjusted = confidence.score < config.confidenceGates.soft;
  if (confidenceAdjusted && (level === 'high' || level === 'elevated')) {
    level = 'moderate';
  }

  return {
    level,
    score: fusionScore,
    percentiles: pctMap,
    confidenceAdjusted,
  };
}
