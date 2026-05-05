/**
 * RAI Circadian Amplification Engine
 * 
 * RAI = R_base × (1 + λ·CircadianDisruption + μ·FatigueFactor + ρ·RhythmPenalty)
 * 
 * λ = 0.25 (circadian), μ = 0–0.15 (fatigue), ρ = 0–0.2 (rhythm)
 * 
 * AI Estimate – Not for Diagnostics
 */

import type { RAIAmplificationResult, CrossSystemInput } from './types/cisTypes';
import type { RhythmState } from '@/components/acurhythm/types';

const LAMBDA = 0.25;

function computeFatigueAmplifier(fatigue?: CrossSystemInput['fatigueClassification']): number {
  if (fatigue === 'High') return 0.15;
  if (fatigue === 'Moderate') return 0.08;
  return 0;
}

function computeRhythmPenalty(rhythmState?: RhythmState): number {
  if (rhythmState === 'AFIB_LIKELY') return 0.2;
  if (rhythmState === 'IRREGULAR') return 0.1;
  return 0;
}

/**
 * Compute amplified RAI with circadian, fatigue, and rhythm factors
 * 
 * @param baseRisk - Base risk score (0–1) from existing trend data
 * @param cisScore - Circadian Integrity Score (0–100)
 * @param crossSystem - Optional cross-system inputs
 */
export function computeAmplifiedRAI(
  baseRisk: number,
  cisScore: number,
  crossSystem?: CrossSystemInput
): RAIAmplificationResult {
  const circadianDisruption = (100 - cisScore) / 100;
  const mu = computeFatigueAmplifier(crossSystem?.fatigueClassification);
  const rho = computeRhythmPenalty(crossSystem?.rhythmState);

  const amplifiedRAI = Math.min(1, baseRisk * (1 + LAMBDA * circadianDisruption + mu + rho));

  // Build drivers list
  const drivers: string[] = [];
  if (circadianDisruption > 0.3) drivers.push('Circadian disruption');
  if (mu > 0) drivers.push(`Fatigue (${crossSystem?.fatigueClassification})`);
  if (rho > 0) drivers.push(`Rhythm (${crossSystem?.rhythmState})`);
  if (drivers.length === 0) drivers.push('Within normal parameters');

  return {
    baseRisk: Math.round(baseRisk * 1000) / 1000,
    amplifiedRAI: Math.round(amplifiedRAI * 1000) / 1000,
    circadianDisruption: Math.round(circadianDisruption * 100) / 100,
    fatigueAmplifier: mu,
    rhythmPenalty: rho,
    lambda: LAMBDA,
    drivers,
  };
}
