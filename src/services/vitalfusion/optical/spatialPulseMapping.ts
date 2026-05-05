/**
 * VitalFusion AI - Spatial Pulse Mapping
 * Divides facial ROI into 8×8 pixel blocks, scores each by cardiac-band
 * amplitude, and selects the top 30–40 % for downstream signal extraction.
 * Update interval: every 3 seconds (caller controls timing).
 */

import type { ROICoordinates } from './roiExtractor';

// ── Public types ──────────────────────────────────────────────────────

export interface PulseBlock {
  /** Block index (row-major) */
  index: number;
  /** Top-left x in image coordinates */
  x: number;
  /** Top-left y in image coordinates */
  y: number;
  /** Block width (px) */
  width: number;
  /** Block height (px) */
  height: number;
  /** Pulse amplitude score (0–1, higher = stronger cardiac signal) */
  score: number;
}

export interface PulseMapResult {
  /** All blocks with their scores */
  allBlocks: PulseBlock[];
  /** Indices of selected (top) blocks */
  selectedIndices: number[];
  /** Number of blocks evaluated */
  totalBlocks: number;
  /** Mean score of selected blocks */
  meanSelectedScore: number;
  /** Grid dimensions */
  gridCols: number;
  gridRows: number;
}

// ── Constants ─────────────────────────────────────────────────────────

const BLOCK_SIZE = 8;
const DEFAULT_SELECTION_RATIO = 0.35; // top 35 %
const CARDIAC_LOW_HZ = 0.7;
const CARDIAC_HIGH_HZ = 4.0;

// ── SpatialPulseMapper ────────────────────────────────────────────────

export class SpatialPulseMapper {
  private selectionRatio: number;
  private lastResult: PulseMapResult | null = null;

  constructor(selectionRatio: number = DEFAULT_SELECTION_RATIO) {
    this.selectionRatio = Math.max(0.1, Math.min(0.6, selectionRatio));
  }

  /**
   * Build a spatial pulse map from a frame buffer.
   * Should be called every ~3 s (90 frames at 30 fps).
   */
  computePulseMap(
    frameBuffer: ImageData[],
    roi: ROICoordinates,
    fps: number = 30
  ): PulseMapResult {
    const numFrames = frameBuffer.length;
    const roiX = Math.floor(roi.x);
    const roiY = Math.floor(roi.y);
    const roiW = Math.floor(roi.width);
    const roiH = Math.floor(roi.height);

    const gridCols = Math.max(1, Math.floor(roiW / BLOCK_SIZE));
    const gridRows = Math.max(1, Math.floor(roiH / BLOCK_SIZE));
    const totalBlocks = gridCols * gridRows;

    const allBlocks: PulseBlock[] = [];

    for (let row = 0; row < gridRows; row++) {
      for (let col = 0; col < gridCols; col++) {
        const bx = roiX + col * BLOCK_SIZE;
        const by = roiY + row * BLOCK_SIZE;
        const bw = Math.min(BLOCK_SIZE, roiX + roiW - bx);
        const bh = Math.min(BLOCK_SIZE, roiY + roiH - by);

        // Extract block-averaged green-channel trace
        const trace = new Float32Array(numFrames);
        for (let f = 0; f < numFrames; f++) {
          const data = frameBuffer[f].data;
          const imgW = frameBuffer[f].width;
          let sum = 0;
          let count = 0;
          for (let py = 0; py < bh; py++) {
            for (let px = 0; px < bw; px++) {
              const idx = ((by + py) * imgW + (bx + px)) * 4;
              sum += data[idx + 1]; // green channel
              count++;
            }
          }
          trace[f] = count > 0 ? sum / count : 0;
        }

        const score = computeCardiacAmplitude(trace, fps);

        allBlocks.push({
          index: row * gridCols + col,
          x: bx,
          y: by,
          width: bw,
          height: bh,
          score
        });
      }
    }

    // Sort by score descending and select top blocks
    const sorted = [...allBlocks].sort((a, b) => b.score - a.score);
    const keepCount = Math.max(1, Math.floor(totalBlocks * this.selectionRatio));
    const selectedIndices = sorted.slice(0, keepCount).map(b => b.index);

    const meanSelectedScore =
      selectedIndices.reduce((s, i) => s + allBlocks[i].score, 0) / keepCount;

    const result: PulseMapResult = {
      allBlocks,
      selectedIndices,
      totalBlocks,
      meanSelectedScore,
      gridCols,
      gridRows
    };

    this.lastResult = result;

    console.log('🗺️ Spatial Pulse Map:', {
      grid: `${gridCols}×${gridRows}`,
      total: totalBlocks,
      selected: keepCount,
      meanScore: meanSelectedScore.toFixed(4)
    });

    return result;
  }

  /**
   * Extract pixel-level green-channel signals from selected blocks
   * for a single frame. Returns one time-series array per pixel.
   */
  extractBlockSignals(
    imageData: ImageData,
    roi: ROICoordinates,
    selectedBlocks: PulseBlock[]
  ): { r: number[]; g: number[]; b: number[] } {
    const pixels = imageData.data;
    const imgW = imageData.width;
    const r: number[] = [];
    const g: number[] = [];
    const b: number[] = [];

    for (const block of selectedBlocks) {
      for (let py = 0; py < block.height; py++) {
        for (let px = 0; px < block.width; px++) {
          const idx = ((block.y + py) * imgW + (block.x + px)) * 4;
          r.push(pixels[idx]);
          g.push(pixels[idx + 1]);
          b.push(pixels[idx + 2]);
        }
      }
    }

    return { r, g, b };
  }

  /** Get cached result from last computePulseMap call */
  getLastResult(): PulseMapResult | null {
    return this.lastResult;
  }

  /** Get PulseBlock objects for given indices */
  getSelectedBlocks(): PulseBlock[] {
    if (!this.lastResult) return [];
    return this.lastResult.selectedIndices.map(i => this.lastResult!.allBlocks[i]);
  }
}

// ── Internal helpers ──────────────────────────────────────────────────

/**
 * Compute cardiac-band amplitude via autocorrelation peak in 0.7–4 Hz range.
 * Returns normalised score (0–1).
 */
function computeCardiacAmplitude(trace: Float32Array, fps: number): number {
  const n = trace.length;
  if (n < fps) return 0;

  // Remove mean
  let mean = 0;
  for (let i = 0; i < n; i++) mean += trace[i];
  mean /= n;

  let energy = 0;
  for (let i = 0; i < n; i++) energy += (trace[i] - mean) ** 2;
  if (energy === 0) return 0;

  // Autocorrelation in cardiac lag range
  const minLag = Math.floor(fps / CARDIAC_HIGH_HZ);
  const maxLag = Math.min(Math.floor(n / 2), Math.ceil(fps / CARDIAC_LOW_HZ));

  let bestCorr = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    for (let i = 0; i < n - lag; i++) {
      corr += (trace[i] - mean) * (trace[i + lag] - mean);
    }
    corr /= energy;
    if (corr > bestCorr) bestCorr = corr;
  }

  // Combine autocorrelation strength with temporal variance
  const variance = energy / n;
  const normVariance = Math.min(1, variance / 100);

  return bestCorr * 0.7 + normVariance * 0.3;
}
