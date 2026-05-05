/**
 * AcuVital One — Metabolic Trend Service
 * 
 * EWMA tracker per parameter (glucose, hba1c, cholesterol).
 * Same pattern as hbTrendService. Minimum 3 scans for trend.
 * 
 * AI Estimate – Not for Diagnostics
 */

import type { MetabolicTrendResult, MetabolicTrendDirection } from './metabolicTypes';

// ============================================================================
// STATE
// ============================================================================

interface ScanEntry { value: number; timestamp: string }

const historyMap: Record<string, ScanEntry[]> = {
  glucose: [],
  hba1c: [],
  cholesterol: [],
};

const MAX_HISTORY = 30;
const MIN_SCANS = 3;
const EWMA_ALPHA = 0.3;

// ============================================================================
// EWMA
// ============================================================================

function computeEwma(values: number[]): number {
  let ewma = values[0];
  for (let i = 1; i < values.length; i++) {
    ewma = EWMA_ALPHA * values[i] + (1 - EWMA_ALPHA) * ewma;
  }
  return ewma;
}

function determineTrend(values: number[]): MetabolicTrendDirection {
  if (values.length < MIN_SCANS) return 'InsufficientData';
  const recent = values.slice(-5);
  const first = recent.slice(0, Math.ceil(recent.length / 2));
  const second = recent.slice(Math.ceil(recent.length / 2));
  const firstMean = first.reduce((a, b) => a + b, 0) / first.length;
  const secondMean = second.reduce((a, b) => a + b, 0) / second.length;
  const delta = secondMean - firstMean;
  const pctChange = Math.abs(delta) / (firstMean || 1);

  if (pctChange < 0.03) return 'Stable';
  return delta > 0 ? 'Rising' : 'Falling';
}

// ============================================================================
// PUBLIC
// ============================================================================

export function updateMetabolicTrend(
  parameter: 'glucose' | 'hba1c' | 'cholesterol',
  value: number,
): MetabolicTrendResult {
  const history = historyMap[parameter];
  history.push({ value, timestamp: new Date().toISOString() });
  if (history.length > MAX_HISTORY) history.shift();

  const values = history.map(e => e.value);
  const direction = determineTrend(values);

  const ewmaValue = values.length > 0 ? computeEwma(values) : value;

  // Delta band
  let deltaMin = 0;
  let deltaMax = 0;
  if (values.length >= MIN_SCANS) {
    const diffs = values.slice(1).map((v, i) => v - values[i]);
    deltaMin = Math.min(...diffs);
    deltaMax = Math.max(...diffs);
  }

  const unit = parameter === 'hba1c' ? '%' : 'mg/dL';
  const dec = parameter === 'hba1c' ? 1 : 0;

  return {
    direction,
    deltaBand: { min: deltaMin, max: deltaMax },
    deltaDisplay: values.length >= MIN_SCANS
      ? `Δ ${deltaMin.toFixed(dec)} to ${deltaMax > 0 ? '+' : ''}${deltaMax.toFixed(dec)} ${unit}`
      : 'Insufficient data',
    scanCount: values.length,
    ewmaValue,
    confidence: Math.min(0.9, values.length / 10),
  };
}
