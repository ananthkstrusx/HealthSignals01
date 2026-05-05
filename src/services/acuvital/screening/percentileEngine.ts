/**
 * PSL: Percentile Engine
 * 
 * Computes percentile position within cohort distribution.
 * Preferred: piecewise interpolation across p5-p95.
 * Fallback: normal CDF z-score.
 */

import type { DistributionStats, PercentileResult } from './types';

/**
 * Piecewise linear interpolation across known percentile points.
 */
function interpolatePercentile(value: number, dist: DistributionStats): number {
  const points: [number, number][] = [
    [dist.p5, 5],
    [dist.p25, 25],
    [dist.p50, 50],
    [dist.p75, 75],
    [dist.p95, 95],
  ];

  if (value <= points[0][0]) return Math.max(0, 5 * (value / points[0][0]));
  if (value >= points[points.length - 1][0]) return Math.min(100, 95 + 5 * ((value - points[points.length - 1][0]) / (points[points.length - 1][0] * 0.1 || 1)));

  for (let i = 0; i < points.length - 1; i++) {
    const [v0, p0] = points[i];
    const [v1, p1] = points[i + 1];
    if (value >= v0 && value <= v1) {
      const t = (v1 - v0) !== 0 ? (value - v0) / (v1 - v0) : 0;
      return p0 + t * (p1 - p0);
    }
  }
  return 50; // Should not reach here
}

/**
 * Normal CDF approximation for z-score fallback.
 */
function normalCdf(z: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.sqrt(2);
  const t = 1.0 / (1.0 + p * x);
  const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return 0.5 * (1.0 + sign * y);
}

/**
 * Compute percentile for a value within a distribution.
 */
export function computePercentile(
  metric: string,
  value: number,
  dist: DistributionStats
): PercentileResult {
  // Preferred: interpolation if we have valid percentile points
  const hasValidPoints = dist.p5 < dist.p95 && dist.p5 !== 0;
  
  if (hasValidPoints) {
    return {
      metric,
      value,
      percentile: Math.max(0, Math.min(100, interpolatePercentile(value, dist))),
      method: 'interpolation',
    };
  }

  // Fallback: z-score → CDF
  if (dist.std > 0) {
    const z = (value - dist.mean) / dist.std;
    return {
      metric,
      value,
      percentile: Math.max(0, Math.min(100, normalCdf(z) * 100)),
      method: 'z_score',
    };
  }

  // No distribution data — return 50th percentile (neutral)
  return { metric, value, percentile: 50, method: 'z_score' };
}
