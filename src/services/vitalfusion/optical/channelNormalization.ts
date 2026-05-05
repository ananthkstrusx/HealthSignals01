/**
 * VitalFusion AI - Per-Frame Channel Normalization
 * Removes camera gain-induced color drift when hardware gain lock is unavailable.
 * Uses exponential moving average (EMA) to track channel means and normalize.
 */

export interface ChannelNormalizationState {
  emaR: number;
  emaG: number;
  emaB: number;
  frameCount: number;
}

export interface NormalizedFrame {
  r: number[];
  g: number[];
  b: number[];
}

const DEFAULT_ALPHA = 0.05; // EMA smoothing factor
const WARMUP_FRAMES = 5;   // Use raw mean during warmup

/**
 * Create a new channel normalization state.
 */
export function createChannelNormalizationState(): ChannelNormalizationState {
  return { emaR: 0, emaG: 0, emaB: 0, frameCount: 0 };
}

/**
 * Normalize RGB channels for a single frame to remove gain drift.
 *
 * Divides each channel value by its running EMA mean, preserving
 * relative color changes (pulse signal) while removing absolute drift.
 *
 * @param r - Red channel pixel values for this frame
 * @param g - Green channel pixel values for this frame
 * @param b - Blue channel pixel values for this frame
 * @param state - Mutable normalization state (updated in-place)
 * @param alpha - EMA smoothing factor (default 0.05)
 * @returns Normalized RGB arrays
 */
export function normalizeFrameChannels(
  r: number[],
  g: number[],
  b: number[],
  state: ChannelNormalizationState,
  alpha: number = DEFAULT_ALPHA
): NormalizedFrame {
  const count = r.length;
  if (count === 0) return { r: [], g: [], b: [] };

  // Compute current frame means
  let sumR = 0, sumG = 0, sumB = 0;
  for (let i = 0; i < count; i++) {
    sumR += r[i];
    sumG += g[i];
    sumB += b[i];
  }
  const meanR = sumR / count;
  const meanG = sumG / count;
  const meanB = sumB / count;

  // Update EMA
  state.frameCount++;
  if (state.frameCount <= WARMUP_FRAMES) {
    // During warmup, use simple running average for stability
    const w = 1 / state.frameCount;
    state.emaR = state.emaR * (1 - w) + meanR * w;
    state.emaG = state.emaG * (1 - w) + meanG * w;
    state.emaB = state.emaB * (1 - w) + meanB * w;
  } else {
    state.emaR = state.emaR * (1 - alpha) + meanR * alpha;
    state.emaG = state.emaG * (1 - alpha) + meanG * alpha;
    state.emaB = state.emaB * (1 - alpha) + meanB * alpha;
  }

  // Normalize: divide each pixel by EMA mean
  // Avoid division by zero
  const normR = state.emaR > 1 ? state.emaR : 1;
  const normG = state.emaG > 1 ? state.emaG : 1;
  const normB = state.emaB > 1 ? state.emaB : 1;

  const outR = new Array(count);
  const outG = new Array(count);
  const outB = new Array(count);

  for (let i = 0; i < count; i++) {
    outR[i] = r[i] / normR;
    outG[i] = g[i] / normG;
    outB[i] = b[i] / normB;
  }

  return { r: outR, g: outG, b: outB };
}

/**
 * Batch-normalize an entire temporal sequence of frames.
 * Useful for offline / post-hoc processing.
 *
 * @param frames - Array of {r, g, b} per frame
 * @param alpha - EMA smoothing factor
 * @returns Normalized frames
 */
export function normalizeFrameSequence(
  frames: Array<{ r: number[]; g: number[]; b: number[] }>,
  alpha: number = DEFAULT_ALPHA
): NormalizedFrame[] {
  const state = createChannelNormalizationState();
  return frames.map(f => normalizeFrameChannels(f.r, f.g, f.b, state, alpha));
}
