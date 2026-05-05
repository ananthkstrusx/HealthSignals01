/**
 * NCE Derived Metrics Engine
 * Computes stability, deviation, recovery, and variability from Z_neuro history.
 */

import type { ZVector, DerivedMetrics, BandedValue } from './nceTypes';

function band(value: number): BandedValue {
  const clamped = Math.max(0, Math.min(1, value));
  return {
    value: clamped,
    low: Math.max(0, clamped * 0.9),
    high: Math.min(1, clamped * 1.1),
  };
}

function vectorVariance(vectors: ZVector[]): number {
  if (vectors.length < 2) return 0;
  const dim = vectors[0].length;
  const mean = new Array(dim).fill(0);
  for (const v of vectors) {
    for (let i = 0; i < dim; i++) mean[i] += v[i];
  }
  for (let i = 0; i < dim; i++) mean[i] /= vectors.length;

  let totalVar = 0;
  for (const v of vectors) {
    for (let i = 0; i < dim; i++) totalVar += (v[i] - mean[i]) ** 2;
  }
  return totalVar / (vectors.length * dim);
}

function vectorDistance(a: ZVector, b: ZVector): number {
  let sum = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    sum += (a[i] - b[i]) ** 2;
  }
  return Math.sqrt(sum);
}

function entropy(vectors: ZVector[]): number {
  if (vectors.length < 2) return 0;
  // Simplified: use variance of magnitudes as entropy proxy
  const mags = vectors.map(v => Math.sqrt(v.reduce((s, x) => s + x * x, 0)));
  const mean = mags.reduce((a, b) => a + b, 0) / mags.length;
  const variance = mags.reduce((s, m) => s + (m - mean) ** 2, 0) / mags.length;
  return Math.min(1, variance * 5);
}

export function computeDerivedMetrics(
  zCurrent: ZVector,
  zBaseline: ZVector | null,
  history: ZVector[]
): DerivedMetrics {
  const baseline = zBaseline || zCurrent;

  // Stability = 1 - variance(Z_neuro over time)
  const variance = vectorVariance(history.length > 0 ? history : [zCurrent]);
  const stability = Math.max(0, Math.min(1, 1 - variance * 10));

  // Deviation = distance(Z_current, Z_baseline)
  const rawDeviation = vectorDistance(zCurrent, baseline);
  const deviation = Math.min(1, rawDeviation / 2);

  // Recovery rate
  let recoveryRate = 0.5;
  if (history.length >= 2) {
    const prevDist = vectorDistance(history[history.length - 2], baseline);
    const currDist = vectorDistance(zCurrent, baseline);
    recoveryRate = Math.max(0, Math.min(1, 0.5 + (prevDist - currDist) * 2));
  }

  // Variability signature = entropy
  const variability = entropy(history.length > 0 ? history : [zCurrent]);

  return {
    stability: band(stability),
    deviation: band(deviation),
    recovery_rate: band(recoveryRate),
    variability_signature: band(variability),
  };
}
