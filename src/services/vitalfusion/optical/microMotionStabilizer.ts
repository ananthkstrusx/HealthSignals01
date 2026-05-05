/**
 * VitalFusion AI - Micro-Motion Stabilizer
 * Tracks FaceMesh landmark displacements between frames and compensates
 * ROI coordinates to cancel subpixel head movements (max 2 px/frame).
 */

import type { ROICoordinates } from './roiExtractor';

// ── Public types ──────────────────────────────────────────────────────

export interface MotionVector {
  dx: number;
  dy: number;
  magnitude: number;
}

export interface StabilizedROI extends ROICoordinates {
  /** Applied compensation offset */
  offsetX: number;
  offsetY: number;
}

// ── Constants ─────────────────────────────────────────────────────────

const MAX_CORRECTION_PX = 2;
const DECAY_FACTOR = 0.95; // slowly drift back toward zero offset

// ── Landmark type (subset of MediaPipe NormalizedLandmark) ────────────

export interface Landmark {
  x: number; // normalised 0–1
  y: number; // normalised 0–1
}

// ── MicroMotionStabilizer ─────────────────────────────────────────────

export class MicroMotionStabilizer {
  private prevLandmarks: Landmark[] | null = null;
  private cumulativeOffsetX = 0;
  private cumulativeOffsetY = 0;
  private frameWidth: number;
  private frameHeight: number;

  constructor(frameWidth: number = 640, frameHeight: number = 480) {
    this.frameWidth = frameWidth;
    this.frameHeight = frameHeight;
  }

  /**
   * Update with new frame landmarks. Returns the inter-frame motion vector.
   * Landmarks should be the full FaceMesh set (or a stable subset).
   */
  update(landmarks: Landmark[]): MotionVector {
    if (!this.prevLandmarks || this.prevLandmarks.length !== landmarks.length) {
      this.prevLandmarks = landmarks.map(l => ({ ...l }));
      return { dx: 0, dy: 0, magnitude: 0 };
    }

    // Compute median displacement across all landmarks (in pixel space)
    const dxValues: number[] = [];
    const dyValues: number[] = [];

    for (let i = 0; i < landmarks.length; i++) {
      dxValues.push((landmarks[i].x - this.prevLandmarks[i].x) * this.frameWidth);
      dyValues.push((landmarks[i].y - this.prevLandmarks[i].y) * this.frameHeight);
    }

    const dx = median(dxValues);
    const dy = median(dyValues);
    const magnitude = Math.sqrt(dx * dx + dy * dy);

    // Clamp to max correction
    const clampedDx = clamp(dx, -MAX_CORRECTION_PX, MAX_CORRECTION_PX);
    const clampedDy = clamp(dy, -MAX_CORRECTION_PX, MAX_CORRECTION_PX);

    // Accumulate offset (with decay toward zero to prevent drift)
    this.cumulativeOffsetX = this.cumulativeOffsetX * DECAY_FACTOR + clampedDx;
    this.cumulativeOffsetY = this.cumulativeOffsetY * DECAY_FACTOR + clampedDy;

    // Store current as previous
    this.prevLandmarks = landmarks.map(l => ({ ...l }));

    return { dx: clampedDx, dy: clampedDy, magnitude };
  }

  /**
   * Shift an ROI by the inverse of the accumulated motion offset.
   */
  stabilizeROI(roi: ROICoordinates): StabilizedROI {
    const offsetX = -this.cumulativeOffsetX;
    const offsetY = -this.cumulativeOffsetY;

    return {
      x: roi.x + offsetX,
      y: roi.y + offsetY,
      width: roi.width,
      height: roi.height,
      offsetX,
      offsetY
    };
  }

  /** Reset accumulated offset (e.g. on new scan session). */
  reset(): void {
    this.prevLandmarks = null;
    this.cumulativeOffsetX = 0;
    this.cumulativeOffsetY = 0;
  }

  /** Current cumulative offset in pixels. */
  getOffset(): { x: number; y: number } {
    return { x: this.cumulativeOffsetX, y: this.cumulativeOffsetY };
  }

  /** Update frame dimensions if camera resolution changes. */
  setFrameSize(width: number, height: number): void {
    this.frameWidth = width;
    this.frameHeight = height;
  }
}

// ── Helpers ───────────────────────────────────────────────────────────

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
