/**
 * AcuVital One — Hb Personalization Service
 * 
 * Rolling median baseline (7-14 scans), deviation detection,
 * lab anchor recalibration. Baseline stored as range (median ± IQR).
 * 
 * AI Estimate – Not for Diagnostics
 */

import type { HbBaseline, HbDeviationResult } from './hbTypes';

// ============================================================================
// MODULE STATE
// ============================================================================

const baselineHistory: number[] = [];
const MIN_SCANS_FOR_BASELINE = 7;
const MAX_BASELINE_WINDOW = 14;
const DEVIATION_THRESHOLD = 1.5; // g/dL

// ============================================================================
// HELPERS
// ============================================================================

function sortedCopy(arr: number[]): number[] {
  return [...arr].sort((a, b) => a - b);
}

function median(sorted: number[]): number {
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function iqr(sorted: number[]): { q1: number; q3: number } {
  const mid = Math.floor(sorted.length / 2);
  const lower = sorted.slice(0, mid);
  const upper = sorted.length % 2 === 0 ? sorted.slice(mid) : sorted.slice(mid + 1);
  return {
    q1: lower.length > 0 ? median(lower) : sorted[0],
    q3: upper.length > 0 ? median(upper) : sorted[sorted.length - 1],
  };
}

// ============================================================================
// PUBLIC API
// ============================================================================

/**
 * Record a new Hb estimate and update the rolling baseline.
 */
export function updateHbBaseline(hbEstimate: number): HbBaseline {
  baselineHistory.push(hbEstimate);

  // Trim to window
  while (baselineHistory.length > MAX_BASELINE_WINDOW) {
    baselineHistory.shift();
  }

  const sorted = sortedCopy(baselineHistory);
  const med = median(sorted);
  const { q1, q3 } = iqr(sorted);
  const established = baselineHistory.length >= MIN_SCANS_FOR_BASELINE;

  return {
    median: parseFloat(med.toFixed(1)),
    iqrRange: {
      min: parseFloat(q1.toFixed(1)),
      max: parseFloat(q3.toFixed(1)),
    },
    displayRange: `${q1.toFixed(1)}–${q3.toFixed(1)} g/dL`,
    scanCount: baselineHistory.length,
    established,
    lastUpdated: new Date().toISOString(),
  };
}

/**
 * Detect deviation of current estimate from personal baseline.
 */
export function detectHbDeviation(
  currentHb: number,
  baseline: HbBaseline
): HbDeviationResult {
  if (!baseline.established) {
    return {
      deviationDetected: false,
      deviationMagnitude: 0,
      direction: 'none',
      baselineRange: baseline.iqrRange,
    };
  }

  const delta = currentHb - baseline.median;
  const magnitude = Math.abs(delta);
  const detected = magnitude > DEVIATION_THRESHOLD;

  return {
    deviationDetected: detected,
    deviationMagnitude: parseFloat(magnitude.toFixed(1)),
    direction: delta > DEVIATION_THRESHOLD ? 'above' : delta < -DEVIATION_THRESHOLD ? 'below' : 'none',
    baselineRange: baseline.iqrRange,
  };
}

/**
 * Reset baseline (e.g., when patient changes or lab recalibration).
 */
export function resetHbBaseline(): void {
  baselineHistory.length = 0;
}
