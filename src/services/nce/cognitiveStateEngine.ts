/**
 * NCE Cognitive State Engine
 * Transforms Z_neuro embedding → interpretable cognitive signals.
 * All outputs as BandedValue with ±10% bands.
 * Uses trained decoder weights from coefficientLoaderService when available.
 */

import type { ZVector, CognitiveState, BandedValue } from './nceTypes';
import { coefficientLoaderService } from '@/services/acuvital/CoefficientLoaderService';

const Z_DIM = 128;

function band(value: number): BandedValue {
  const clamped = Math.max(0, Math.min(1, value));
  return {
    value: clamped,
    low: Math.max(0, clamped * 0.9),
    high: Math.min(1, clamped * 1.1),
    label: clamped > 0.7 ? 'High' : clamped > 0.4 ? 'Moderate' : 'Low',
  };
}

/** State dimension indices: 0=cognitive_load, 1=fatigue, 2=attention, 3=emotional_stability, 4=neuro_risk, 5=seizure_risk, 6=decline_risk */
function decodeStateDimension(z: ZVector, stateIdx: number, bias: number = 0): number {
  const nce = coefficientLoaderService.getNCECoefficients();

  if (nce?.nce_cognitive_decoder_weights) {
    // Use trained decoder weights: sum(z[d] * decoder[d][stateIdx]) for all d
    const weights = nce.nce_cognitive_decoder_weights;
    let sum = 0;
    for (let d = 0; d < Math.min(Z_DIM, weights.length); d++) {
      sum += z[d] * (weights[d]?.[stateIdx] || 0);
    }
    return Math.max(0, Math.min(1, sum + 0.5 + bias));
  }

  // Fallback: heuristic projection using Z subspaces
  const startDim = stateIdx * 16;
  const count = 16;
  let sum = 0;
  for (let i = 0; i < count && (startDim + i) < Z_DIM; i++) {
    const w = Math.cos((startDim + i) * 0.3) * 0.5;
    sum += z[startDim + i] * w;
  }
  return Math.max(0, Math.min(1, (sum / count) + 0.5 + bias));
}

export function computeCognitiveState(zNeuro: ZVector): CognitiveState {
  return {
    cognitive_load: band(decodeStateDimension(zNeuro, 0)),
    fatigue: band(decodeStateDimension(zNeuro, 1)),
    attention: band(decodeStateDimension(zNeuro, 2)),
    emotional_stability: band(decodeStateDimension(zNeuro, 3)),
    neuro_risk: band(decodeStateDimension(zNeuro, 4, -0.1)),
    seizure_risk: band(decodeStateDimension(zNeuro, 5, -0.2)),
    decline_risk: band(decodeStateDimension(zNeuro, 6, -0.1)),
  };
}
