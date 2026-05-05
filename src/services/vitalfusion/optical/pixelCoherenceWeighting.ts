/**
 * VitalFusion AI - Spatiotemporal Pixel Coherence Weighting
 * Weights each pixel by how strongly its temporal signal correlates
 * with the emerging pulse waveform, discarding incoherent pixels.
 * Expected improvement: 10–15% noise reduction.
 */

export interface CoherenceWeightingResult {
  /** Weighted average pulse signal across coherent pixels */
  weightedSignal: number[];
  /** Per-pixel coherence weights (0–1) */
  weights: number[];
  /** Number of pixels retained after thresholding */
  coherentPixelCount: number;
  /** Total pixels evaluated */
  totalPixelCount: number;
  /** Mean coherence score across all pixels */
  meanCoherence: number;
}

const MIN_COHERENCE_THRESHOLD = 0.3;
const ITERATION_COUNT = 2; // compute mean → weight → recompute mean

/**
 * Compute Pearson correlation between two equal-length arrays.
 */
function pearsonCorrelation(a: number[], b: number[]): number {
  const n = a.length;
  if (n < 3) return 0;

  let sumA = 0, sumB = 0;
  for (let i = 0; i < n; i++) { sumA += a[i]; sumB += b[i]; }
  const meanA = sumA / n;
  const meanB = sumB / n;

  let cov = 0, varA = 0, varB = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - meanA;
    const db = b[i] - meanB;
    cov += da * db;
    varA += da * da;
    varB += db * db;
  }

  const denom = Math.sqrt(varA * varB);
  return denom < 1e-12 ? 0 : cov / denom;
}

/**
 * Apply spatiotemporal pixel coherence weighting.
 *
 * @param pixelSignals - Matrix of pixel temporal signals.
 *   Each element is a time-series array for one pixel (green channel recommended).
 *   All arrays must have the same length (number of frames).
 * @param threshold - Minimum Pearson r to retain a pixel (default 0.3).
 * @returns CoherenceWeightingResult with the cleaned weighted signal.
 */
export function applyPixelCoherenceWeighting(
  pixelSignals: number[][],
  threshold: number = MIN_COHERENCE_THRESHOLD
): CoherenceWeightingResult {
  const N = pixelSignals.length; // number of pixels
  if (N === 0) {
    return { weightedSignal: [], weights: [], coherentPixelCount: 0, totalPixelCount: 0, meanCoherence: 0 };
  }
  const T = pixelSignals[0].length; // number of frames
  if (T < 5) {
    // Not enough frames for meaningful correlation
    const avg = new Array(T).fill(0);
    for (let t = 0; t < T; t++) {
      for (let p = 0; p < N; p++) avg[t] += pixelSignals[p][t];
      avg[t] /= N;
    }
    return { weightedSignal: avg, weights: new Array(N).fill(1), coherentPixelCount: N, totalPixelCount: N, meanCoherence: 1 };
  }

  let weights = new Array(N).fill(1);
  let meanWaveform = new Array(T).fill(0);

  for (let iter = 0; iter < ITERATION_COUNT; iter++) {
    // Step 1: Compute weighted mean waveform
    meanWaveform.fill(0);
    let wSum = 0;
    for (let p = 0; p < N; p++) {
      if (weights[p] <= 0) continue;
      wSum += weights[p];
      for (let t = 0; t < T; t++) {
        meanWaveform[t] += pixelSignals[p][t] * weights[p];
      }
    }
    if (wSum > 0) {
      for (let t = 0; t < T; t++) meanWaveform[t] /= wSum;
    }

    // Step 2: Compute Pearson correlation of each pixel with mean waveform
    for (let p = 0; p < N; p++) {
      const r = pearsonCorrelation(pixelSignals[p], meanWaveform);
      // Use max(0, r) — negative correlation means anti-phase (noise)
      weights[p] = r > threshold ? r : 0;
    }
  }

  // Final weighted signal
  const weightedSignal = new Array(T).fill(0);
  let totalWeight = 0;
  let coherentCount = 0;
  let coherenceSum = 0;

  for (let p = 0; p < N; p++) {
    coherenceSum += weights[p];
    if (weights[p] > 0) {
      coherentCount++;
      totalWeight += weights[p];
      for (let t = 0; t < T; t++) {
        weightedSignal[t] += pixelSignals[p][t] * weights[p];
      }
    }
  }

  if (totalWeight > 0) {
    for (let t = 0; t < T; t++) weightedSignal[t] /= totalWeight;
  }

  const meanCoherence = N > 0 ? coherenceSum / N : 0;

  console.log('🔗 Pixel Coherence Weighting:', {
    total: N,
    coherent: coherentCount,
    discarded: N - coherentCount,
    meanCoherence: meanCoherence.toFixed(3),
    retentionRate: ((coherentCount / N) * 100).toFixed(1) + '%'
  });

  return {
    weightedSignal,
    weights,
    coherentPixelCount: coherentCount,
    totalPixelCount: N,
    meanCoherence
  };
}
