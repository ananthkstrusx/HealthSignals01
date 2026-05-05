/**
 * NCE Temporal Intelligence Engine
 * EWMA-based trajectory tracking over Z_neuro embeddings.
 */

import type { ZVector, TemporalTrajectory, BandedValue, TrajectoryDirection } from './nceTypes';

const Z_DIM = 128;
const MAX_WINDOW = 20;
const MIN_SAMPLES_FOR_TRAJECTORY = 3;
const EWMA_ALPHA = 0.3;

// Module-level state for rolling window
let embeddingHistory: ZVector[] = [];
let baselineEmbedding: ZVector | null = null;

function band(value: number, pct: number = 0.1): BandedValue {
  const low = Math.max(0, value * (1 - pct));
  const high = Math.min(1, value * (1 + pct));
  return { value, low, high };
}

function vectorMagnitude(v: ZVector): number {
  return Math.sqrt(v.reduce((s, x) => s + x * x, 0));
}

function vectorDistance(a: ZVector, b: ZVector): number {
  let sum = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    sum += (a[i] - b[i]) ** 2;
  }
  return Math.sqrt(sum);
}

function vectorVariance(vectors: ZVector[]): number {
  if (vectors.length < 2) return 0;
  const mean = new Array(Z_DIM).fill(0);
  for (const v of vectors) {
    for (let i = 0; i < Z_DIM; i++) mean[i] += v[i];
  }
  for (let i = 0; i < Z_DIM; i++) mean[i] /= vectors.length;

  let totalVar = 0;
  for (const v of vectors) {
    for (let i = 0; i < Z_DIM; i++) {
      totalVar += (v[i] - mean[i]) ** 2;
    }
  }
  return totalVar / (vectors.length * Z_DIM);
}

export function processTemporalStep(zNeuro: ZVector): TemporalTrajectory {
  // Update history
  embeddingHistory.push([...zNeuro]);
  if (embeddingHistory.length > MAX_WINDOW) {
    embeddingHistory = embeddingHistory.slice(-MAX_WINDOW);
  }

  // Update baseline (rolling median approximation — use EWMA of first 7 samples)
  if (embeddingHistory.length <= 7) {
    if (!baselineEmbedding) {
      baselineEmbedding = [...zNeuro];
    } else {
      for (let i = 0; i < Z_DIM; i++) {
        baselineEmbedding[i] = baselineEmbedding[i] * (1 - EWMA_ALPHA) + zNeuro[i] * EWMA_ALPHA;
      }
    }
  }

  const baseline = baselineEmbedding || zNeuro;

  // Drift score: distance from baseline
  const rawDrift = vectorDistance(zNeuro, baseline);
  const driftNorm = Math.min(1, rawDrift / 2); // normalize to 0-1

  // Instability index: variance over recent window
  const recentWindow = embeddingHistory.slice(-5);
  const rawVariance = vectorVariance(recentWindow);
  const instabilityNorm = Math.min(1, rawVariance * 10);

  // Recovery rate: rate of return toward baseline
  let recoveryNorm = 0.5;
  if (embeddingHistory.length >= 2) {
    const prevDist = vectorDistance(embeddingHistory[embeddingHistory.length - 2], baseline);
    const currDist = vectorDistance(zNeuro, baseline);
    const delta = prevDist - currDist;
    recoveryNorm = Math.max(0, Math.min(1, 0.5 + delta * 2));
  }

  // Trajectory direction
  let direction: TrajectoryDirection = 'stable';
  if (embeddingHistory.length >= MIN_SAMPLES_FOR_TRAJECTORY) {
    const recent3 = embeddingHistory.slice(-3);
    const dists = recent3.map(v => vectorDistance(v, baseline));
    const trend = dists[2] - dists[0];
    if (trend > 0.1) direction = 'declining';
    else if (trend < -0.1) direction = 'improving';
  }

  return {
    trajectory_direction: direction,
    drift_score: band(driftNorm),
    instability_index: band(instabilityNorm),
    recovery_rate: band(recoveryNorm),
  };
}

/** Reset temporal state (e.g., for new patient) */
export function resetTemporalState(): void {
  embeddingHistory = [];
  baselineEmbedding = null;
}
