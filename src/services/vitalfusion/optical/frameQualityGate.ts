/**
 * VitalFusion AI - Frame Quality Gate
 * Per-frame quality checks to reject frames that would degrade signal quality.
 */

export interface FrameQualityResult {
  accept: boolean;
  reason?: string;
  metrics: {
    sharpness: number;
    brightnessChange: number;
    colorDeviation: number;
  };
}

const SHARPNESS_THRESHOLD = 50; // Laplacian variance minimum
const BRIGHTNESS_SPIKE_THRESHOLD = 0.10; // 10% max brightness change
const COLOR_DEVIATION_THRESHOLD = 0.15; // 15% max color shift

/**
 * Evaluate a single frame for quality — reject blurry, overexposed, or shifted frames.
 *
 * @param currentFrame - Current video frame
 * @param previousFrame - Previous video frame (for temporal checks)
 * @param roi - Optional ROI to focus quality checks on face region
 */
export function evaluateFrameQuality(
  currentFrame: ImageData,
  previousFrame: ImageData | null,
  roi?: { x: number; y: number; width: number; height: number }
): FrameQualityResult {
  // 1. Sharpness via Laplacian variance
  const sharpness = computeLaplacianVariance(currentFrame, roi);

  // 2. Brightness spike detection
  let brightnessChange = 0;
  if (previousFrame) {
    brightnessChange = computeBrightnessChange(currentFrame, previousFrame, roi);
  }

  // 3. Color deviation (hue stability)
  let colorDeviation = 0;
  if (previousFrame) {
    colorDeviation = computeColorDeviation(currentFrame, previousFrame, roi);
  }

  // Decision
  if (sharpness < SHARPNESS_THRESHOLD) {
    return {
      accept: false,
      reason: 'low_sharpness',
      metrics: { sharpness, brightnessChange, colorDeviation },
    };
  }
  if (brightnessChange > BRIGHTNESS_SPIKE_THRESHOLD) {
    return {
      accept: false,
      reason: 'brightness_spike',
      metrics: { sharpness, brightnessChange, colorDeviation },
    };
  }
  if (colorDeviation > COLOR_DEVIATION_THRESHOLD) {
    return {
      accept: false,
      reason: 'color_deviation',
      metrics: { sharpness, brightnessChange, colorDeviation },
    };
  }

  return {
    accept: true,
    metrics: { sharpness, brightnessChange, colorDeviation },
  };
}

/**
 * Compute Laplacian variance as a sharpness metric.
 * Higher values = sharper image.
 */
function computeLaplacianVariance(
  frame: ImageData,
  roi?: { x: number; y: number; width: number; height: number }
): number {
  const data = frame.data;
  const w = frame.width;
  const h = frame.height;

  const x0 = roi ? Math.max(1, Math.floor(roi.x)) : 1;
  const y0 = roi ? Math.max(1, Math.floor(roi.y)) : 1;
  const x1 = roi ? Math.min(w - 2, Math.floor(roi.x + roi.width)) : w - 2;
  const y1 = roi ? Math.min(h - 2, Math.floor(roi.y + roi.height)) : h - 2;

  let sum = 0;
  let sumSq = 0;
  let count = 0;

  // Sample every 3rd pixel for performance
  for (let y = y0; y < y1; y += 3) {
    for (let x = x0; x < x1; x += 3) {
      // Laplacian kernel: [0, 1, 0; 1, -4, 1; 0, 1, 0]
      const idx = (y * w + x) * 4;
      const center = data[idx + 1]; // Green channel
      const top = data[((y - 1) * w + x) * 4 + 1];
      const bottom = data[((y + 1) * w + x) * 4 + 1];
      const left = data[(y * w + x - 1) * 4 + 1];
      const right = data[(y * w + x + 1) * 4 + 1];

      const laplacian = top + bottom + left + right - 4 * center;
      sum += laplacian;
      sumSq += laplacian * laplacian;
      count++;
    }
  }

  if (count === 0) return 0;
  const mean = sum / count;
  return sumSq / count - mean * mean; // Variance
}

/**
 * Compute relative brightness change between frames.
 */
function computeBrightnessChange(
  current: ImageData,
  previous: ImageData,
  roi?: { x: number; y: number; width: number; height: number }
): number {
  const avgCurrent = computeAverageBrightness(current, roi);
  const avgPrevious = computeAverageBrightness(previous, roi);

  if (avgPrevious === 0) return 0;
  return Math.abs(avgCurrent - avgPrevious) / avgPrevious;
}

/**
 * Compute color deviation (average hue shift) between frames.
 */
function computeColorDeviation(
  current: ImageData,
  previous: ImageData,
  roi?: { x: number; y: number; width: number; height: number }
): number {
  const avgCur = computeAverageColor(current, roi);
  const avgPrev = computeAverageColor(previous, roi);

  if (avgPrev.total === 0) return 0;

  // Compute relative shift in R/G and B/G ratios (chrominance stability)
  const curRG = avgCur.r / (avgCur.g || 1);
  const prevRG = avgPrev.r / (avgPrev.g || 1);
  const curBG = avgCur.b / (avgCur.g || 1);
  const prevBG = avgPrev.b / (avgPrev.g || 1);

  const rgShift = Math.abs(curRG - prevRG) / (prevRG || 1);
  const bgShift = Math.abs(curBG - prevBG) / (prevBG || 1);

  return (rgShift + bgShift) / 2;
}

function computeAverageBrightness(
  frame: ImageData,
  roi?: { x: number; y: number; width: number; height: number }
): number {
  const data = frame.data;
  const w = frame.width;

  const x0 = roi ? Math.floor(roi.x) : 0;
  const y0 = roi ? Math.floor(roi.y) : 0;
  const x1 = roi ? Math.floor(roi.x + roi.width) : frame.width;
  const y1 = roi ? Math.floor(roi.y + roi.height) : frame.height;

  let sum = 0;
  let count = 0;

  for (let y = y0; y < y1; y += 4) {
    for (let x = x0; x < x1; x += 4) {
      const idx = (y * w + x) * 4;
      sum += 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      count++;
    }
  }

  return count > 0 ? sum / count : 0;
}

function computeAverageColor(
  frame: ImageData,
  roi?: { x: number; y: number; width: number; height: number }
): { r: number; g: number; b: number; total: number } {
  const data = frame.data;
  const w = frame.width;

  const x0 = roi ? Math.floor(roi.x) : 0;
  const y0 = roi ? Math.floor(roi.y) : 0;
  const x1 = roi ? Math.floor(roi.x + roi.width) : frame.width;
  const y1 = roi ? Math.floor(roi.y + roi.height) : frame.height;

  let rSum = 0, gSum = 0, bSum = 0, count = 0;

  for (let y = y0; y < y1; y += 4) {
    for (let x = x0; x < x1; x += 4) {
      const idx = (y * w + x) * 4;
      rSum += data[idx];
      gSum += data[idx + 1];
      bSum += data[idx + 2];
      count++;
    }
  }

  return {
    r: count > 0 ? rSum / count : 0,
    g: count > 0 ? gSum / count : 0,
    b: count > 0 ? bSum / count : 0,
    total: count,
  };
}
