/**
 * PSL: Distribution Engine
 * 
 * Loads cohort distribution stats from config JSONB.
 * Applies hybrid model weighting (synthetic vs real).
 */

import type { PSLConfig, DistributionStats, CohortKey } from './types';

/**
 * Get distribution stats for a metric within a cohort.
 * Falls back through progressively simpler cohort keys → "default".
 */
export function getDistribution(
  config: PSLConfig,
  cohort: CohortKey,
  metric: string
): DistributionStats | null {
  const dists = config.cohortDistributions;

  // Try exact cohort key first
  if (dists[cohort.key]?.[metric]) {
    return dists[cohort.key][metric] as DistributionStats;
  }

  // Fallback: try just gender_ageBand
  const { gender, ageBand } = cohort.dimensions;
  if (gender && ageBand) {
    const fallbackKey = `${gender.toLowerCase()}_${ageBand}`;
    if (dists[fallbackKey]?.[metric]) {
      return dists[fallbackKey][metric] as DistributionStats;
    }
  }

  // Fallback: default cohort
  if (dists['default']?.[metric]) {
    return dists['default'][metric] as DistributionStats;
  }

  return null;
}

/**
 * Blend synthetic and real distributions using config weights.
 * Only applicable when both distributions are available.
 */
export function blendDistributions(
  synthetic: DistributionStats,
  real: DistributionStats,
  config: PSLConfig
): DistributionStats {
  const w = config.distributionBlend;
  const ws = w.synthetic;
  const wr = w.real;

  return {
    p5: ws * synthetic.p5 + wr * real.p5,
    p25: ws * synthetic.p25 + wr * real.p25,
    p50: ws * synthetic.p50 + wr * real.p50,
    p75: ws * synthetic.p75 + wr * real.p75,
    p95: ws * synthetic.p95 + wr * real.p95,
    mean: ws * synthetic.mean + wr * real.mean,
    std: ws * synthetic.std + wr * real.std,
  };
}
