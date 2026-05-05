/**
 * Rule 5: Color-Space Decorrelation (RAW rPPG FIX)
 * id: spectrasense.raw.color_decorrelation
 * 
 * Problem fixed: Illumination overpowering pulse
 * Action: Force hemoglobin-dominant channel separation
 * 
 * If you're averaging RGB → this is why HR is high.
 */

import type { ColorDecorrelationResult } from './types';
import { RAW_GOVERNOR_IDS, RAW_LOG_REASONS } from './types';

/**
 * Apply chrominance projection to extract hemoglobin-dominant signal
 * NEVER use raw RGB average - this causes illumination to overpower pulse
 */
export function applyChrominanceProjection(
  redChannel: number[] | undefined,
  greenChannel: number[],
  blueChannel: number[] | undefined
): ColorDecorrelationResult {
  // If only green channel available, use it but mark as less reliable
  if (!redChannel || !blueChannel || redChannel.length === 0 || blueChannel.length === 0) {
    console.log(`⚠️ [${RAW_GOVERNOR_IDS.COLOR_DECORRELATION}] Only green channel available - using GREEN_ONLY method`);
    return {
      decorrelatedSignal: normalizeSignal(greenChannel),
      method: 'GREEN_ONLY',
      greenRedPhaseValid: false,
      hemoglobinDominant: false
    };
  }

  const n = Math.min(redChannel.length, greenChannel.length, blueChannel.length);
  
  // Normalize channels first
  const R = normalizeSignal(redChannel.slice(0, n));
  const G = normalizeSignal(greenChannel.slice(0, n));
  const B = normalizeSignal(blueChannel.slice(0, n));

  // Check green-red phase relationship (hemoglobin causes anti-phase in R vs G)
  const greenRedPhaseValid = checkGreenRedPhase(G, R);

  // Try CHROM method first (de Haan & Jeanne, 2013)
  const chromResult = applyCHROM(R, G, B);
  
  // Validate CHROM result quality
  if (chromResult.quality > 0.5) {
    console.log(`✅ [${RAW_GOVERNOR_IDS.COLOR_DECORRELATION}] ${RAW_LOG_REASONS.COLOR_DECORRELATED}:`, {
      method: 'CHROM',
      quality: chromResult.quality.toFixed(3),
      greenRedPhaseValid,
      signalLength: n
    });

    return {
      decorrelatedSignal: chromResult.signal,
      method: 'CHROM',
      greenRedPhaseValid,
      hemoglobinDominant: chromResult.quality > 0.7
    };
  }

  // Fall back to POS method (Wang et al., 2017)
  const posResult = applyPOS(R, G, B);

  console.log(`✅ [${RAW_GOVERNOR_IDS.COLOR_DECORRELATION}] ${RAW_LOG_REASONS.COLOR_DECORRELATED}:`, {
    method: 'POS',
    quality: posResult.quality.toFixed(3),
    greenRedPhaseValid,
    signalLength: n
  });

  return {
    decorrelatedSignal: posResult.signal,
    method: 'POS',
    greenRedPhaseValid,
    hemoglobinDominant: posResult.quality > 0.7
  };
}

/**
 * CHROM method (Chrominance-based)
 * X = 3R - 2G
 * Y = 1.5R + G - 1.5B
 * S = X - αY where α = std(X) / std(Y)
 */
function applyCHROM(R: number[], G: number[], B: number[]): { signal: number[]; quality: number } {
  const n = R.length;
  const X: number[] = new Array(n);
  const Y: number[] = new Array(n);

  // Build chrominance signals
  for (let i = 0; i < n; i++) {
    X[i] = 3 * R[i] - 2 * G[i];
    Y[i] = 1.5 * R[i] + G[i] - 1.5 * B[i];
  }

  // Calculate alpha (ratio of standard deviations)
  const stdX = standardDeviation(X);
  const stdY = standardDeviation(Y);
  
  if (stdY === 0) {
    return { signal: G, quality: 0 };
  }

  const alpha = stdX / stdY;

  // Final signal: S = X - αY
  const S: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    S[i] = X[i] - alpha * Y[i];
  }

  // Quality metric: how well decorrelated from intensity
  const intensity = R.map((r, i) => (r + G[i] + B[i]) / 3);
  const correlation = Math.abs(pearsonCorrelation(S, intensity));
  const quality = 1 - correlation; // Lower correlation = better decorrelation

  return { signal: normalizeSignal(S), quality };
}

/**
 * POS method (Plane Orthogonal to Skin)
 * Projects onto plane orthogonal to skin-tone vector
 */
function applyPOS(R: number[], G: number[], B: number[]): { signal: number[]; quality: number } {
  const n = R.length;
  
  // Skin vector approximation (can be adapted for skin tone)
  const skinVector = { r: 0.77, g: 0.51, b: 0.39 };
  
  // Project onto orthogonal plane
  const S: number[] = new Array(n);
  
  for (let i = 0; i < n; i++) {
    // Compute cross-product based projection
    const p1 = G[i] - B[i];
    const p2 = -2 * R[i] + G[i] + B[i];
    S[i] = p1 + (1.5 * p2);
  }

  // Quality metric
  const intensity = R.map((r, i) => (r + G[i] + B[i]) / 3);
  const correlation = Math.abs(pearsonCorrelation(S, intensity));
  const quality = 1 - correlation;

  return { signal: normalizeSignal(S), quality };
}

/**
 * Check green-red phase relationship
 * Hemoglobin absorption creates specific phase relationship between channels
 */
export function checkGreenRedPhase(
  greenChannel: number[],
  redChannel: number[]
): boolean {
  // In rPPG, green and red channels should be roughly anti-correlated
  // due to different hemoglobin absorption at these wavelengths
  const correlation = pearsonCorrelation(greenChannel, redChannel);
  
  // Expect negative or low correlation for valid PPG
  // High positive correlation suggests illumination artifact
  const isValid = correlation < 0.5;

  console.log(`🔬 [${RAW_GOVERNOR_IDS.COLOR_DECORRELATION}] Green-Red phase check:`, {
    correlation: correlation.toFixed(3),
    isValid,
    expectation: 'correlation < 0.5 for hemoglobin-driven signal'
  });

  return isValid;
}

/**
 * Normalize signal to zero mean, unit variance
 */
function normalizeSignal(signal: number[]): number[] {
  if (signal.length === 0) return signal;
  
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  const std = standardDeviation(signal);
  
  if (std === 0) return signal.map(() => 0);
  
  return signal.map(v => (v - mean) / std);
}

/**
 * Calculate standard deviation
 */
function standardDeviation(arr: number[]): number {
  if (arr.length === 0) return 0;
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  const variance = arr.reduce((a, b) => a + (b - mean) ** 2, 0) / arr.length;
  return Math.sqrt(variance);
}

/**
 * Calculate Pearson correlation coefficient
 */
function pearsonCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n === 0) return 0;

  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;

  let numerator = 0;
  let denomX = 0;
  let denomY = 0;

  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    numerator += dx * dy;
    denomX += dx * dx;
    denomY += dy * dy;
  }

  const denominator = Math.sqrt(denomX * denomY);
  if (denominator === 0) return 0;

  return numerator / denominator;
}
