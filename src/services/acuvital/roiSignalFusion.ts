/**
 * AcuVital One — ROI Signal Fusion (Phase B)
 * 
 * Fuses PPG signals from multiple facial ROIs using reliability-weighted averaging:
 *   PPG_final = Σ(ROI_signal × ROI_reliability) / Σ(ROI_reliability)
 */

import type { ROISignal } from './multiRoiExtractor';
import type { ROIReliabilityScore } from './roiReliabilityScorer';
import { getEffectiveROIWeight } from './roiReliabilityScorer';

export interface FusedSignal {
  R: number[];
  G: number[];
  B: number[];
  fusionQuality: number; // 0-1, how well ROIs agreed
  roiContributions: Record<string, number>; // per-ROI contribution %
}

/**
 * Fuse multi-ROI signals into a single PPG signal using reliability-weighted averaging.
 * 
 * @param roiSignals - Per-ROI extracted signals
 * @param reliabilityScores - Per-ROI reliability scores
 * @returns Fused signal with quality metadata
 */
export function fuseROISignals(
  roiSignals: ROISignal[],
  reliabilityScores: ROIReliabilityScore[]
): FusedSignal {
  if (roiSignals.length === 0) {
    return { R: [], G: [], B: [], fusionQuality: 0, roiContributions: {} };
  }

  // Calculate effective weights
  const weights: number[] = reliabilityScores.map(getEffectiveROIWeight);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);

  if (totalWeight === 0) {
    // Fallback: use first ROI with equal weight
    const first = roiSignals[0];
    return {
      R: [...first.R],
      G: [...first.G],
      B: [...first.B],
      fusionQuality: 0,
      roiContributions: { [first.region]: 1.0 },
    };
  }

  // Normalize weights
  const normalizedWeights = weights.map((w) => w / totalWeight);

  // Find common signal length (minimum across all ROIs)
  const signalLength = Math.min(...roiSignals.map((s) => s.G.length));

  // Weighted averaging per sample
  const fusedR = new Array(signalLength).fill(0);
  const fusedG = new Array(signalLength).fill(0);
  const fusedB = new Array(signalLength).fill(0);

  for (let i = 0; i < roiSignals.length; i++) {
    const w = normalizedWeights[i];
    const roi = roiSignals[i];
    for (let t = 0; t < signalLength; t++) {
      fusedR[t] += (roi.R[t] ?? 0) * w;
      fusedG[t] += (roi.G[t] ?? 0) * w;
      fusedB[t] += (roi.B[t] ?? 0) * w;
    }
  }

  // Compute fusion quality: cross-ROI agreement (correlation of G channels)
  const fusionQuality = computeCrossROIAgreement(roiSignals, signalLength);

  // Per-ROI contributions
  const roiContributions: Record<string, number> = {};
  for (let i = 0; i < roiSignals.length; i++) {
    roiContributions[roiSignals[i].region] = normalizedWeights[i];
  }

  return { R: fusedR, G: fusedG, B: fusedB, fusionQuality, roiContributions };
}

/**
 * Compute cross-ROI agreement as mean pairwise correlation of G channels.
 */
function computeCrossROIAgreement(roiSignals: ROISignal[], length: number): number {
  if (roiSignals.length < 2 || length < 10) return 0;

  let totalCorr = 0;
  let pairCount = 0;

  for (let i = 0; i < roiSignals.length; i++) {
    for (let j = i + 1; j < roiSignals.length; j++) {
      const corr = pearsonCorrelation(
        roiSignals[i].G.slice(0, length),
        roiSignals[j].G.slice(0, length)
      );
      if (!isNaN(corr)) {
        totalCorr += Math.abs(corr);
        pairCount++;
      }
    }
  }

  return pairCount > 0 ? totalCorr / pairCount : 0;
}

/**
 * Pearson correlation coefficient.
 */
function pearsonCorrelation(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 5) return 0;

  let sumA = 0, sumB = 0, sumAB = 0, sumA2 = 0, sumB2 = 0;
  for (let i = 0; i < n; i++) {
    sumA += a[i];
    sumB += b[i];
    sumAB += a[i] * b[i];
    sumA2 += a[i] * a[i];
    sumB2 += b[i] * b[i];
  }

  const denom = Math.sqrt((n * sumA2 - sumA * sumA) * (n * sumB2 - sumB * sumB));
  if (denom === 0) return 0;
  return (n * sumAB - sumA * sumB) / denom;
}
