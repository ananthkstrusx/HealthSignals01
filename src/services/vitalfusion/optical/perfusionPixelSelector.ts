/**
 * VitalFusion AI - Perfusion-Based Pixel Selection
 * Ranks pixels by temporal periodicity in the cardiac band and selects the top 30-40%.
 */

import type { ROICoordinates } from './roiExtractor';

export interface PerfusionSelectionResult {
  selectedIndices: number[];
  totalPixels: number;
  selectionRatio: number;
  meanPerfusionScore: number;
}

const DEFAULT_SELECTION_RATIO = 0.35; // top 35%
const CARDIAC_LOW_HZ = 0.7;
const CARDIAC_HIGH_HZ = 4.0;

/**
 * Select pixels with highest perfusion (pulsatile) signal within an ROI.
 *
 * @param frameBuffer - Array of ImageData frames (green channel used)
 * @param roi - ROI coordinates within each frame
 * @param fps - Capture frame rate
 * @param selectionRatio - Fraction of pixels to keep (0.3-0.4)
 */
export function selectPerfusionPixels(
  frameBuffer: ImageData[],
  roi: ROICoordinates,
  fps: number = 30,
  selectionRatio: number = DEFAULT_SELECTION_RATIO
): PerfusionSelectionResult {
  const numFrames = frameBuffer.length;
  if (numFrames < fps) {
    // Not enough frames for meaningful analysis
    return { selectedIndices: [], totalPixels: 0, selectionRatio: 0, meanPerfusionScore: 0 };
  }

  const roiWidth = Math.floor(roi.width);
  const roiHeight = Math.floor(roi.height);
  const totalPixels = roiWidth * roiHeight;
  if (totalPixels === 0) {
    return { selectedIndices: [], totalPixels: 0, selectionRatio: 0, meanPerfusionScore: 0 };
  }

  // Build per-pixel temporal traces (green channel — best for rPPG)
  const scores = new Float32Array(totalPixels);

  // Subsample pixels for performance (analyze every 2nd pixel if ROI is large)
  const step = totalPixels > 5000 ? 2 : 1;

  for (let py = 0; py < roiHeight; py += step) {
    for (let px = 0; px < roiWidth; px += step) {
      const pixelIdx = py * roiWidth + px;
      const trace = new Float32Array(numFrames);

      // Extract green channel temporal trace for this pixel
      const imgX = Math.floor(roi.x) + px;
      const imgY = Math.floor(roi.y) + py;

      for (let f = 0; f < numFrames; f++) {
        const frameWidth = frameBuffer[f].width;
        const dataIdx = (imgY * frameWidth + imgX) * 4;
        trace[f] = frameBuffer[f].data[dataIdx + 1]; // Green channel
      }

      // Compute perfusion score via autocorrelation in cardiac band
      scores[pixelIdx] = computePixelPerfusion(trace, fps);

      // Copy score to skipped neighbors
      if (step > 1) {
        if (px + 1 < roiWidth) scores[py * roiWidth + px + 1] = scores[pixelIdx];
        if (py + 1 < roiHeight) scores[(py + 1) * roiWidth + px] = scores[pixelIdx];
      }
    }
  }

  // Rank and select top pixels
  const indexed = Array.from(scores).map((score, idx) => ({ idx, score }));
  indexed.sort((a, b) => b.score - a.score);

  const keepCount = Math.max(1, Math.floor(totalPixels * selectionRatio));
  const selectedIndices = indexed.slice(0, keepCount).map(p => p.idx);

  const meanPerfusionScore = selectedIndices.reduce((s, i) => s + scores[i], 0) / keepCount;

  console.log('💓 Perfusion Pixel Selection:', {
    totalPixels,
    selected: keepCount,
    ratio: (selectionRatio * 100).toFixed(0) + '%',
    meanScore: meanPerfusionScore.toFixed(4),
  });

  return { selectedIndices, totalPixels, selectionRatio, meanPerfusionScore };
}

/**
 * Compute perfusion score for a single pixel's temporal trace.
 * Uses normalized autocorrelation in the cardiac frequency band.
 */
function computePixelPerfusion(trace: Float32Array, fps: number): number {
  const n = trace.length;

  // Remove mean
  let mean = 0;
  for (let i = 0; i < n; i++) mean += trace[i];
  mean /= n;

  let norm = 0;
  for (let i = 0; i < n; i++) norm += (trace[i] - mean) ** 2;
  if (norm === 0) return 0;

  // Search for autocorrelation peak in cardiac lag range
  const minLag = Math.floor(fps / CARDIAC_HIGH_HZ); // ~7 at 30fps
  const maxLag = Math.min(Math.floor(n / 2), Math.ceil(fps / CARDIAC_LOW_HZ)); // ~43 at 30fps

  let bestCorr = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    for (let i = 0; i < n - lag; i++) {
      corr += (trace[i] - mean) * (trace[i + lag] - mean);
    }
    corr /= norm;
    if (corr > bestCorr) bestCorr = corr;
  }

  // Also factor in temporal variance (higher = more pulsatile)
  const variance = norm / n;
  const normalizedVariance = Math.min(1, variance / 100); // Scale: variance of 100 → 1.0

  return bestCorr * 0.7 + normalizedVariance * 0.3;
}

/**
 * Extract pixel values from selected indices for a single frame.
 */
export function extractSelectedPixels(
  imageData: ImageData,
  roi: ROICoordinates,
  selectedIndices: number[]
): { r: number[]; g: number[]; b: number[] } {
  const roiWidth = Math.floor(roi.width);
  const r: number[] = [];
  const g: number[] = [];
  const b: number[] = [];
  const pixels = imageData.data;
  const imgWidth = imageData.width;

  for (const idx of selectedIndices) {
    const py = Math.floor(idx / roiWidth);
    const px = idx % roiWidth;
    const imgX = Math.floor(roi.x) + px;
    const imgY = Math.floor(roi.y) + py;
    const dataIdx = (imgY * imgWidth + imgX) * 4;

    r.push(pixels[dataIdx]);
    g.push(pixels[dataIdx + 1]);
    b.push(pixels[dataIdx + 2]);
  }

  return { r, g, b };
}
