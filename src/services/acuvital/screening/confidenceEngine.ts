/**
 * PSL: Confidence Engine
 * 
 * Computes composite confidence from config-driven weights.
 * Gates scans: reject / soft / full trust.
 */

import type { PSLConfig, ConfidenceResult, ConfidenceGateResult, ConfidenceInputFactors } from './types';

export function computeScreeningConfidence(
  factors: ConfidenceInputFactors,
  config: PSLConfig
): ConfidenceResult {
  const w = config.confidenceWeights;

  const score = Math.max(0, Math.min(1,
    w.signal_quality * factors.signalQuality +
    w.motion_inverse * (1 - factors.motion) +
    w.temporal_stability * factors.temporalStability +
    w.sensor_consistency * factors.sensorConsistency +
    w.lighting * factors.lighting +
    w.physiological_plausibility * factors.physiologicalPlausibility
  ));

  const gates = config.confidenceGates;
  let gate: ConfidenceGateResult;
  if (score < gates.reject) {
    gate = 'reject';
  } else if (score < gates.soft) {
    gate = 'soft';
  } else {
    gate = 'full';
  }

  return {
    score,
    gate,
    factors: {
      signalQuality: factors.signalQuality,
      motionInverse: 1 - factors.motion,
      temporalStability: factors.temporalStability,
      sensorConsistency: factors.sensorConsistency,
      lighting: factors.lighting,
      physiologicalPlausibility: factors.physiologicalPlausibility,
    },
  };
}
