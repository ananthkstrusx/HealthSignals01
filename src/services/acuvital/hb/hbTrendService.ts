/**
 * AcuVital One — Hb Trend Detection Service
 * 
 * EWMA tracker over scan history.
 * Output: trend direction + delta band (e.g. "Δ -0.3 to +0.1 g/dL").
 * Minimum 3 scans for trend determination.
 * 
 * AI Estimate – Not for Diagnostics
 */

import type { HbTrendResult, HbTrendDirection } from './hbTypes';

// ============================================================================
// MODULE STATE (scan history)
// ============================================================================

interface HbScanEntry {
  hbEstimate: number;
  timestamp: string;
}

const scanHistory: HbScanEntry[] = [];
const MAX_HISTORY = 30;
const MIN_SCANS_FOR_TREND = 3;
const EWMA_ALPHA = 0.3; // smoothing factor

// ============================================================================
// EWMA COMPUTATION
// ============================================================================

function computeEWMA(values: number[], alpha: number): number {
  if (values.length === 0) return 0;
  let ewma = values[0];
  for (let i = 1; i < values.length; i++) {
    ewma = alpha * values[i] + (1 - alpha) * ewma;
  }
  return ewma;
}

// ============================================================================
// PUBLIC API
// ============================================================================

/**
 * Record a new Hb estimate and compute trend.
 * Returns trend direction with a delta band.
 */
export function updateHbTrend(hbEstimate: number): HbTrendResult {
  // Record
  scanHistory.push({
    hbEstimate,
    timestamp: new Date().toISOString(),
  });

  // Trim to max
  while (scanHistory.length > MAX_HISTORY) {
    scanHistory.shift();
  }

  // Insufficient data
  if (scanHistory.length < MIN_SCANS_FOR_TREND) {
    return {
      direction: 'InsufficientData',
      deltaBand: { min: 0, max: 0 },
      deltaDisplay: 'Insufficient scans',
      scanCount: scanHistory.length,
      ewmaValue: hbEstimate,
      confidence: 0,
    };
  }

  const values = scanHistory.map(e => e.hbEstimate);
  const ewmaCurrent = computeEWMA(values, EWMA_ALPHA);

  // Compare oldest third vs newest third
  const thirdLen = Math.max(1, Math.floor(values.length / 3));
  const oldValues = values.slice(0, thirdLen);
  const newValues = values.slice(-thirdLen);

  const oldMean = oldValues.reduce((a, b) => a + b, 0) / oldValues.length;
  const newMean = newValues.reduce((a, b) => a + b, 0) / newValues.length;

  const delta = newMean - oldMean;

  // Delta band: ±5% of absolute delta (or ±0.1 minimum)
  const halfWidth = Math.max(0.1, Math.abs(delta) * 0.5);
  const deltaMin = parseFloat((delta - halfWidth).toFixed(1));
  const deltaMax = parseFloat((delta + halfWidth).toFixed(1));

  // Direction classification
  let direction: HbTrendDirection;
  if (delta < -0.3) direction = 'Declining';
  else if (delta > 0.3) direction = 'Improving';
  else direction = 'Stable';

  // Format display
  const minSign = deltaMin >= 0 ? '+' : '';
  const maxSign = deltaMax >= 0 ? '+' : '';
  const deltaDisplay = `Δ ${minSign}${deltaMin} to ${maxSign}${deltaMax} g/dL`;

  // Confidence based on scan count
  const confidence = Math.min(0.9, 0.3 + (scanHistory.length / MAX_HISTORY) * 0.6);

  return {
    direction,
    deltaBand: { min: deltaMin, max: deltaMax },
    deltaDisplay,
    scanCount: scanHistory.length,
    ewmaValue: ewmaCurrent,
    confidence,
  };
}

/**
 * Reset trend history (e.g., when patient changes).
 */
export function resetHbTrendHistory(): void {
  scanHistory.length = 0;
}
