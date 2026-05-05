/**
 * VitalFusion AI - Signal Denoising Module
 * Haar wavelet-based denoising for physiological waveform clarity.
 * Runs in <5ms for 900-sample signals (30fps × 30s).
 */

/**
 * Haar wavelet forward transform (in-place, iterative).
 * Decomposes signal into approximation + detail coefficients.
 */
function haarForward(data: number[]): number[] {
  const n = data.length;
  const result = [...data];
  const sqrt2 = Math.SQRT2;

  let len = n;
  while (len >= 2) {
    const half = len >> 1;
    const temp = new Array(len);

    for (let i = 0; i < half; i++) {
      temp[i] = (result[2 * i] + result[2 * i + 1]) / sqrt2;         // approximation
      temp[half + i] = (result[2 * i] - result[2 * i + 1]) / sqrt2;  // detail
    }

    for (let i = 0; i < len; i++) result[i] = temp[i];
    len = half;
  }

  return result;
}

/**
 * Haar wavelet inverse transform (reconstruction).
 */
function haarInverse(data: number[]): number[] {
  const n = data.length;
  const result = [...data];
  const sqrt2 = Math.SQRT2;

  let len = 2;
  while (len <= n) {
    const half = len >> 1;
    const temp = new Array(len);

    for (let i = 0; i < half; i++) {
      temp[2 * i] = (result[i] + result[half + i]) / sqrt2;
      temp[2 * i + 1] = (result[i] - result[half + i]) / sqrt2;
    }

    for (let i = 0; i < len; i++) result[i] = temp[i];
    len <<= 1;
  }

  return result;
}

/**
 * Compute universal threshold (VisuShrink) for wavelet coefficients.
 * threshold = σ * √(2 * ln(n))
 * σ estimated from median absolute deviation of finest detail coefficients.
 */
function computeThreshold(detailCoeffs: number[]): number {
  if (detailCoeffs.length === 0) return 0;

  // MAD estimator for noise σ
  const absCoeffs = detailCoeffs.map(Math.abs);
  absCoeffs.sort((a, b) => a - b);
  const median = absCoeffs[Math.floor(absCoeffs.length / 2)];
  const sigma = median / 0.6745; // MAD-based σ estimate

  return sigma * Math.sqrt(2 * Math.log(detailCoeffs.length));
}

/**
 * Soft thresholding: shrink coefficients toward zero.
 * Preserves physiological peaks better than hard thresholding.
 */
function softThreshold(value: number, threshold: number): number {
  if (Math.abs(value) <= threshold) return 0;
  return value > 0 ? value - threshold : value + threshold;
}

/**
 * Pad signal to nearest power of 2 (required for Haar transform).
 */
function padToPowerOf2(signal: number[]): { padded: number[]; originalLength: number } {
  const originalLength = signal.length;
  let n = 1;
  while (n < originalLength) n <<= 1;

  if (n === originalLength) return { padded: [...signal], originalLength };

  // Symmetric padding (mirror)
  const padded = new Array(n).fill(0);
  for (let i = 0; i < originalLength; i++) padded[i] = signal[i];
  for (let i = originalLength; i < n; i++) {
    padded[i] = signal[2 * originalLength - i - 2] ?? signal[originalLength - 1];
  }

  return { padded, originalLength };
}

/**
 * Apply wavelet-based denoising to a physiological signal.
 *
 * @param signal - Input signal array
 * @param levels - Number of decomposition levels (auto-calculated if not specified)
 * @param preservePeaks - If true, uses gentler thresholding to preserve systolic upstrokes
 * @returns Denoised signal
 */
export function applyWaveletDenoising(
  signal: number[],
  levels?: number,
  preservePeaks: boolean = true
): number[] {
  if (signal.length < 8) return [...signal];

  const { padded, originalLength } = padToPowerOf2(signal);
  const n = padded.length;

  // Auto-select levels: log2(n) - 2, capped at 6
  const maxLevels = Math.floor(Math.log2(n));
  const decompositionLevels = levels ?? Math.min(maxLevels - 2, 6);

  // Forward transform
  const coeffs = haarForward(padded);

  // Apply soft thresholding to detail coefficients at each level
  // Skip the coarsest level (approximation) — that's the signal shape
  let detailStart = n >> 1; // Finest detail starts at n/2
  let detailLength = n >> 1;

  for (let level = 0; level < decompositionLevels; level++) {
    const levelStart = detailStart >> level || 1;
    const levelLen = detailLength >> level || 1;

    if (levelStart + levelLen > n) break;

    // Extract detail coefficients at this level
    const details = coeffs.slice(levelStart, levelStart + levelLen);
    const threshold = computeThreshold(details);

    // For peak preservation, reduce threshold at coarser levels
    // (coarser levels capture the pulse waveform shape)
    const adjustedThreshold = preservePeaks
      ? threshold * (1 - level * 0.15) // Gentler at coarser levels
      : threshold;

    for (let i = 0; i < levelLen; i++) {
      if (levelStart + i < n) {
        coeffs[levelStart + i] = softThreshold(coeffs[levelStart + i], Math.max(0, adjustedThreshold));
      }
    }
  }

  // Inverse transform
  const denoised = haarInverse(coeffs);

  // Trim to original length
  const result = denoised.slice(0, originalLength);

  console.log('🧠 Wavelet Denoising Applied:', {
    signalLength: originalLength,
    paddedLength: n,
    levels: decompositionLevels,
    preservePeaks,
  });

  return result;
}

/**
 * Compute noise reduction ratio (for diagnostics).
 * Returns the ratio of noise power removed.
 */
export function computeNoiseReduction(original: number[], denoised: number[]): number {
  const len = Math.min(original.length, denoised.length);
  if (len === 0) return 0;

  let noisePower = 0;
  let signalPower = 0;

  for (let i = 0; i < len; i++) {
    const noise = original[i] - denoised[i];
    noisePower += noise * noise;
    signalPower += original[i] * original[i];
  }

  return signalPower > 0 ? noisePower / signalPower : 0;
}
