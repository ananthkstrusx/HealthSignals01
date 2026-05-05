/**
 * AcuVital One — Multi-ROI Signal Extractor (Phase B)
 * 
 * Extracts independent PPG signals from 5 facial regions given a video frame
 * and face landmark data. Each ROI produces an independent R/G/B signal array.
 * 
 * Regions:
 * - Forehead (60%×25% — highest skin density, best signal)
 * - Left Cheek (30%×35%)
 * - Right Cheek (30%×35%)
 * - Nose Bridge (20%×15%)
 * - Peri-orbital (25%×20%)
 */

export type ROIRegion = 'forehead' | 'leftCheek' | 'rightCheek' | 'noseBridge' | 'periorbital';

export interface ROIBounds {
  x: number; // fractional [0,1] left offset relative to face bounding box
  y: number; // fractional [0,1] top offset
  width: number; // fractional width
  height: number; // fractional height
}

export interface ROISignal {
  region: ROIRegion;
  R: number[];
  G: number[];
  B: number[];
  pixelCount: number;
  skinExposure: number; // 0-1, fraction of ROI pixels that are skin
}

export interface MultiROIExtractionResult {
  signals: ROISignal[];
  frameCount: number;
  stableFrameCount: number;
  stableFrameRatio: number;
  isValid: boolean;
}

/**
 * Default ROI region definitions (fractional coordinates relative to face bounding box).
 */
export const ROI_DEFINITIONS: Record<ROIRegion, ROIBounds> = {
  forehead:    { x: 0.20, y: 0.05, width: 0.60, height: 0.25 },
  leftCheek:   { x: 0.05, y: 0.40, width: 0.30, height: 0.35 },
  rightCheek:  { x: 0.65, y: 0.40, width: 0.30, height: 0.35 },
  noseBridge:  { x: 0.40, y: 0.30, width: 0.20, height: 0.15 },
  periorbital: { x: 0.20, y: 0.25, width: 0.60, height: 0.15 },
};

/**
 * ROI reliability weights (used by fusion layer).
 * Forehead has highest weight due to best skin density and least occlusion.
 */
export const ROI_WEIGHTS: Record<ROIRegion, number> = {
  forehead: 1.5,
  leftCheek: 1.0,
  rightCheek: 1.0,
  noseBridge: 0.8,
  periorbital: 0.7,
};

/**
 * Motion threshold for frame rejection.
 * Frames with motion_score > this value are rejected.
 */
const FRAME_MOTION_THRESHOLD = 0.6;
const MIN_STABLE_FRAME_RATIO = 0.70;

/**
 * Extract multi-ROI PPG signals from a sequence of frames.
 * 
 * @param frames - Array of ImageData frames from camera
 * @param faceBounds - Bounding box of detected face { x, y, width, height } in pixel coords
 * @param motionScores - Per-frame motion scores (0-1)
 * @returns Multi-ROI signal extraction result
 */
export function extractMultiROISignals(
  frames: ImageData[],
  faceBounds: { x: number; y: number; width: number; height: number },
  motionScores: number[]
): MultiROIExtractionResult {
  const regions: ROIRegion[] = ['forehead', 'leftCheek', 'rightCheek', 'noseBridge', 'periorbital'];

  // Initialize signal arrays
  const signals: Record<ROIRegion, { R: number[]; G: number[]; B: number[]; pixels: number; skinPixels: number }> = {} as any;
  for (const region of regions) {
    signals[region] = { R: [], G: [], B: [], pixels: 0, skinPixels: 0 };
  }

  let stableFrameCount = 0;

  for (let f = 0; f < frames.length; f++) {
    const frame = frames[f];
    const motionScore = motionScores[f] ?? 0;

    // Frame rejection
    if (motionScore > FRAME_MOTION_THRESHOLD) continue;
    stableFrameCount++;

    for (const region of regions) {
      const roi = ROI_DEFINITIONS[region];

      // Convert fractional ROI to pixel coordinates within face bounds
      const roiX = Math.floor(faceBounds.x + roi.x * faceBounds.width);
      const roiY = Math.floor(faceBounds.y + roi.y * faceBounds.height);
      const roiW = Math.floor(roi.width * faceBounds.width);
      const roiH = Math.floor(roi.height * faceBounds.height);

      // Extract mean R, G, B from ROI
      let sumR = 0, sumG = 0, sumB = 0, count = 0, skinCount = 0;

      for (let y = roiY; y < roiY + roiH && y < frame.height; y++) {
        for (let x = roiX; x < roiX + roiW && x < frame.width; x++) {
          const idx = (y * frame.width + x) * 4;
          const r = frame.data[idx];
          const g = frame.data[idx + 1];
          const b = frame.data[idx + 2];

          // Simple skin detection (YCbCr space heuristic)
          if (isSkinPixel(r, g, b)) {
            sumR += r;
            sumG += g;
            sumB += b;
            skinCount++;
          }
          count++;
        }
      }

      if (skinCount > 0) {
        signals[region].R.push(sumR / skinCount);
        signals[region].G.push(sumG / skinCount);
        signals[region].B.push(sumB / skinCount);
        signals[region].pixels = count;
        signals[region].skinPixels = skinCount;
      } else {
        // No skin pixels detected — push NaN-safe zero
        signals[region].R.push(0);
        signals[region].G.push(0);
        signals[region].B.push(0);
      }
    }
  }

  const stableFrameRatio = frames.length > 0 ? stableFrameCount / frames.length : 0;

  const roiSignals: ROISignal[] = regions.map((region) => ({
    region,
    R: signals[region].R,
    G: signals[region].G,
    B: signals[region].B,
    pixelCount: signals[region].pixels,
    skinExposure: signals[region].pixels > 0
      ? signals[region].skinPixels / signals[region].pixels
      : 0,
  }));

  return {
    signals: roiSignals,
    frameCount: frames.length,
    stableFrameCount,
    stableFrameRatio,
    isValid: stableFrameRatio >= MIN_STABLE_FRAME_RATIO,
  };
}

/**
 * Simple skin pixel detection using RGB heuristic.
 * Based on widely-used skin color rules in YCbCr/RGB space.
 */
function isSkinPixel(r: number, g: number, b: number): boolean {
  // Rule-based skin detection (fast, no ML)
  const isSkin =
    r > 95 && g > 40 && b > 20 &&
    r > g && r > b &&
    Math.abs(r - g) > 15 &&
    (r - Math.min(g, b)) > 15;
  return isSkin;
}
