/**
 * Arbitration Aggregator — Weighted Decision Logic
 *
 * Aggregates 10 dimension scores via weighted sum.
 * Decision rule:
 *   any hard_fail           → REJECTED
 *   final_score ≥ 0.85      → VALID
 *   0.65 ≤ score < 0.85     → ADJUSTED
 *   score < 0.65            → REJECTED
 *
 * Governance mapping:
 *   VALID    → APPROVED
 *   ADJUSTED → CONDITIONAL
 *   REJECTED → REJECTED
 */

import {
  ArbitrationDimensionResult,
  ArbitrationOutput,
  ArbitrationStatus,
  ChecklistItem,
  DimensionWeights,
  DimensionKey,
  DEFAULT_DIMENSION_WEIGHTS,
  ValidationStatus,
  AGENT_VERSION,
} from './types';

// ─── Score → Legacy Status Mapping ───

export function statusFromScore(score: number): ValidationStatus {
  if (score >= 0.75) return 'validated';
  if (score >= 0.5) return 'reduced_confidence';
  return 'not_validated';
}

// ─── Arbitration → Governance Mapping ───

export function arbitrationToGovernance(status: ArbitrationStatus): ValidationStatus {
  switch (status) {
    case 'valid': return 'validated';
    case 'adjusted': return 'reduced_confidence';
    case 'rejected': return 'not_validated';
  }
}

// ─── Dimension Key Mapping ───

const DIMENSION_KEY_MAP: Record<string, DimensionKey> = {
  'Physiological Plausibility': 'physiological_plausibility',
  'Cross-Signal Consistency': 'cross_signal_consistency',
  'Threshold Validation': 'threshold_validation',
  'Trajectory Validation': 'trajectory_validation',
  'Confidence Bounds': 'confidence_bounds',
  'Noise / Artifact Rejection': 'noise_artifact_rejection',
  'Demographic Alignment': 'demographic_alignment',
  'Calibration Integrity': 'calibration_integrity',
  'Context Consistency': 'context_consistency',
  'Graph Coherence': 'graph_coherence',
};

// ─── Aggregation ───

export function aggregateDimensions(
  results: ArbitrationDimensionResult[],
  weights: DimensionWeights = DEFAULT_DIMENSION_WEIGHTS
): ArbitrationOutput {
  // Check for hard fails
  const hardFails = results.filter(r => r.hardFail);
  const hasHardFail = hardFails.length > 0;

  // Compute weighted sum
  let weightedSum = 0;
  const dimensionScores: Record<string, number> = {};

  for (const result of results) {
    const key = DIMENSION_KEY_MAP[result.dimension];
    if (key) {
      const weight = weights[key] ?? 0;
      weightedSum += weight * result.score;
      dimensionScores[key] = result.score;
    }
  }

  // Compute confidence as min of key confidence-related scores
  const confidenceResult = results.find(r => r.dimension === 'Confidence Bounds');
  const noiseResult = results.find(r => r.dimension === 'Noise / Artifact Rejection');
  const confidence = Math.min(
    confidenceResult?.score ?? 1.0,
    noiseResult?.score ?? 1.0
  );

  // Decision rule
  let status: ArbitrationStatus;
  const adjustments: string[] = [];

  if (hasHardFail) {
    status = 'rejected';
    adjustments.push(...hardFails.map(f => `Hard fail: ${f.dimension} — ${f.explanation}`));
  } else if (weightedSum >= 0.85) {
    status = 'valid';
  } else if (weightedSum >= 0.65) {
    status = 'adjusted';
    adjustments.push('Risk level downgraded by 1 tier');
    adjustments.push('Extreme values capped for display');
    adjustments.push('Uncertainty flag raised');
  } else {
    status = 'rejected';
    adjustments.push(`Weighted score ${(weightedSum * 100).toFixed(0)}% below minimum threshold (65%).`);
  }

  // Build legacy checklist items from arbitration results
  const checklist: ChecklistItem[] = results.map(r => ({
    dimension: r.dimension,
    status: statusFromScore(r.score),
    explanation: r.explanation,
    timestamp: r.timestamp,
    agentVersion: r.agentVersion,
    score: r.score,
  }));

  return {
    status,
    finalScore: weightedSum,
    dimensionScores,
    adjustments,
    confidence,
    checklist,
  };
}
