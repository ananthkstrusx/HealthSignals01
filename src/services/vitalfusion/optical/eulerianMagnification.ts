/**
 * VitalFusion AI - Eulerian Video Magnification
 * Implements a 3-level spatial pyramid with temporal filtering
 * to amplify subtle physiological color variations.
 */

export interface MagnificationResult {
  magnifiedSignal: number[];
  pyramidLevels: number;
  amplification: number;
}

const NUM_LEVELS = 3;
const DEFAULT_AMPLIFICATION = 4;

/**
 * Apply Eulerian video magnification to a temporal signal.
 * Simplified 1D implementation optimized for browser performance.
 *
 * Instead of building a full 2D spatial pyramid per frame (expensive),
 * this operates on the spatially-averaged ROI signal and applies
 * multi-scale temporal decomposition + amplification.
 *
 * @param signal - Temporal ROI average signal
 * @param fps - Frame rate
 * @param amplification - Color amplification factor
 * @param lowCutoff - Low frequency bound (Hz)
 * @param highCutoff - High frequency bound (Hz)
 */
export function applyEulerianMagnification(
  signal: number[],
  fps: number = 30,
  amplification: number = DEFAULT_AMPLIFICATION,
  lowCutoff: number = 0.7,
  highCutoff: number = 4.0
): MagnificationResult {
  const n = signal.length;
  if (n < fps) {
    return { magnifiedSignal: [...signal], pyramidLevels: 0, amplification };
  }

  // Step 1: Build temporal Gaussian pyramid (multi-scale decomposition)
  const pyramid = buildTemporalPyramid(signal, NUM_LEVELS);

  // Step 2: Apply temporal bandpass filter at each level
  const filteredLevels = pyramid.map(level =>
    temporalBandpass(level, fps, lowCutoff, highCutoff)
  );

  // Step 3: Amplify each level (higher levels get slightly less amplification)
  const amplifiedLevels = filteredLevels.map((level, i) => {
    const levelAmp = amplification * (1 - i * 0.15); // Slightly reduce at coarser scales
    return level.map(v => v * levelAmp);
  });

  // Step 4: Reconstruct from pyramid
  const reconstructed = reconstructFromPyramid(amplifiedLevels, n);

  // Step 5: Add amplified signal back to original
  const result: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    result[i] = signal[i] + reconstructed[i];
  }

  console.log('🔬 Eulerian Magnification:', {
    pyramidLevels: NUM_LEVELS,
    amplification,
    band: `${lowCutoff}-${highCutoff} Hz`,
    signalLength: n,
  });

  return { magnifiedSignal: result, pyramidLevels: NUM_LEVELS, amplification };
}

/**
 * Build a temporal Gaussian pyramid by successive downsampling.
 */
function buildTemporalPyramid(signal: number[], levels: number): number[][] {
  const pyramid: number[][] = [signal];
  let current = signal;

  for (let l = 1; l < levels; l++) {
    const downsampled = gaussianDownsample(current);
    pyramid.push(downsampled);
    current = downsampled;
  }

  return pyramid;
}

/**
 * Gaussian downsample: blur then decimate by 2.
 */
function gaussianDownsample(signal: number[]): number[] {
  const n = signal.length;
  // Gaussian blur kernel [1, 4, 6, 4, 1] / 16
  const blurred = new Array(n);
  for (let i = 0; i < n; i++) {
    const im2 = signal[Math.max(0, i - 2)];
    const im1 = signal[Math.max(0, i - 1)];
    const i0 = signal[i];
    const ip1 = signal[Math.min(n - 1, i + 1)];
    const ip2 = signal[Math.min(n - 1, i + 2)];
    blurred[i] = (im2 + 4 * im1 + 6 * i0 + 4 * ip1 + ip2) / 16;
  }

  // Decimate by 2
  const result: number[] = [];
  for (let i = 0; i < n; i += 2) {
    result.push(blurred[i]);
  }
  return result;
}

/**
 * Apply temporal bandpass to a signal level.
 */
function temporalBandpass(
  signal: number[],
  fps: number,
  lowCutoff: number,
  highCutoff: number
): number[] {
  const n = signal.length;
  if (n < 3) return new Array(n).fill(0);

  // Adjust cutoffs for decimated levels
  const effectiveFps = fps; // Already accounted for in pyramid

  // High-pass
  const alphaHP = 1 / (1 + effectiveFps / (2 * Math.PI * lowCutoff));
  const hp = new Array(n);
  hp[0] = 0;
  for (let i = 1; i < n; i++) {
    hp[i] = alphaHP * (hp[i - 1] + signal[i] - signal[i - 1]);
  }

  // Low-pass
  const alphaLP = (2 * Math.PI * highCutoff) / (effectiveFps + 2 * Math.PI * highCutoff);
  const result = new Array(n);
  result[0] = hp[0];
  for (let i = 1; i < n; i++) {
    result[i] = alphaLP * hp[i] + (1 - alphaLP) * result[i - 1];
  }

  return result;
}

/**
 * Reconstruct signal from amplified pyramid levels.
 */
function reconstructFromPyramid(levels: number[][], targetLength: number): number[] {
  // Start from coarsest level and upsample back
  let current = levels[levels.length - 1];

  for (let l = levels.length - 2; l >= 0; l--) {
    // Upsample to match this level's length
    const upsampled = upsample(current, levels[l].length);
    // Add contributions
    current = upsampled.map((v, i) => v + levels[l][i]);
  }

  // Ensure output matches target length
  while (current.length < targetLength) current.push(current[current.length - 1] ?? 0);
  return current.slice(0, targetLength);
}

/**
 * Upsample signal by factor of 2 with linear interpolation.
 */
function upsample(signal: number[], targetLength: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < signal.length; i++) {
    result.push(signal[i]);
    if (result.length < targetLength) {
      const next = signal[Math.min(i + 1, signal.length - 1)];
      result.push((signal[i] + next) / 2);
    }
  }
  while (result.length < targetLength) result.push(result[result.length - 1] ?? 0);
  return result.slice(0, targetLength);
}
