/**
 * Value Band Formatter & Spike Detection for AcuVital One
 * 
 * Converts point estimates into bounded interval displays (No-Point-Estimate policy).
 * Detects spikes when current value deviates significantly from anchor/baseline.
 * 
 * AI Estimate – Not for Diagnostics
 */

// ============================================================================
// TYPES
// ============================================================================

export type MetricType =
  | 'heart_rate' | 'respiratory_rate' | 'spo2' | 'temperature'
  | 'blood_pressure_systolic' | 'blood_pressure_diastolic'
  | 'hemoglobin' | 'hba1c' | 'glucose' | 'cholesterol'
  | 'sodium' | 'potassium' | 'chloride' | 'calcium' | 'magnesium';

export interface ValueBand {
  bandMin: number;
  bandMax: number;
  display: string;
}

export interface SpikeResult {
  isSpike: boolean;
  direction: 'up' | 'down' | 'none';
  deviationPct: number;
  severity: 'none' | 'mild' | 'sharp';
}

// ============================================================================
// BAND WIDTH CONFIG (per metric type)
// ============================================================================

interface BandConfig {
  /** Percentage-based half-width (e.g., 0.05 = ±5%) */
  pct?: number;
  /** Absolute half-width (e.g., 1 = ±1 unit) */
  abs?: number;
  /** Decimal places for display */
  decimals: number;
}

const BAND_CONFIG: Record<MetricType, BandConfig> = {
  heart_rate:                { pct: 0.05, decimals: 0 },
  respiratory_rate:          { pct: 0.10, decimals: 0 },
  spo2:                      { abs: 1, decimals: 0 },
  temperature:               { abs: 0.3, decimals: 1 },
  blood_pressure_systolic:   { pct: 0.08, decimals: 0 },
  blood_pressure_diastolic:  { pct: 0.08, decimals: 0 },
  hemoglobin:                { pct: 0.05, decimals: 1 },
  hba1c:                     { abs: 0.2, decimals: 1 },
  glucose:                   { pct: 0.08, decimals: 0 },
  cholesterol:               { pct: 0.05, decimals: 0 },
  sodium:                    { pct: 0.03, decimals: 0 },
  potassium:                 { pct: 0.03, decimals: 1 },
  chloride:                  { pct: 0.03, decimals: 0 },
  calcium:                   { pct: 0.03, decimals: 1 },
  magnesium:                 { pct: 0.03, decimals: 1 },
};

// ============================================================================
// SPIKE THRESHOLDS (deviation % from anchor to flag)
// ============================================================================

const SPIKE_THRESHOLDS: Record<MetricType, number> = {
  heart_rate: 12,
  respiratory_rate: 20,
  spo2: 3,            // absolute % drop treated as percentage of anchor
  temperature: 1.4,   // ~0.5°C / 36.5°C ≈ 1.4%
  blood_pressure_systolic: 15,
  blood_pressure_diastolic: 15,
  hemoglobin: 10,
  hba1c: 10,
  glucose: 10,
  cholesterol: 10,
  sodium: 8,
  potassium: 8,
  chloride: 8,
  calcium: 8,
  magnesium: 8,
};

// ============================================================================
// FORMAT VALUE AS BAND
// ============================================================================

/**
 * Convert a point value to a bounded interval display string.
 * Example: formatValueAsBand(72, 'heart_rate') => { bandMin: 68, bandMax: 76, display: '68-76' }
 */
export function formatValueAsBand(
  value: number | undefined | null,
  metricType: MetricType,
  _unit?: string
): ValueBand {
  if (value === undefined || value === null || value <= 0) {
    return { bandMin: 0, bandMax: 0, display: '--' };
  }

  const config = BAND_CONFIG[metricType] || { pct: 0.05, decimals: 0 };
  
  let halfWidth: number;
  if (config.abs !== undefined) {
    halfWidth = config.abs;
  } else {
    halfWidth = value * (config.pct || 0.05);
  }

  const bandMin = value - halfWidth;
  const bandMax = value + halfWidth;
  const d = config.decimals;

  const minStr = bandMin.toFixed(d);
  const maxStr = bandMax.toFixed(d);

  return {
    bandMin: parseFloat(minStr),
    bandMax: parseFloat(maxStr),
    display: `${minStr}–${maxStr}`,
  };
}

// ============================================================================
// SPIKE DETECTION
// ============================================================================

/**
 * Detect if a value has spiked relative to anchor/baseline.
 * Returns spike info with direction, percentage, and severity.
 */
export function detectSpike(
  currentValue: number | undefined | null,
  anchorValue: number | undefined | null,
  metricType: MetricType
): SpikeResult {
  const none: SpikeResult = { isSpike: false, direction: 'none', deviationPct: 0, severity: 'none' };

  if (
    currentValue === undefined || currentValue === null || currentValue <= 0 ||
    anchorValue === undefined || anchorValue === null || anchorValue <= 0
  ) {
    return none;
  }

  const deviationPct = Math.abs((currentValue - anchorValue) / anchorValue) * 100;
  const threshold = SPIKE_THRESHOLDS[metricType] || 10;

  if (deviationPct <= threshold) {
    return none;
  }

  const direction: 'up' | 'down' = currentValue > anchorValue ? 'up' : 'down';
  const severity: 'mild' | 'sharp' = deviationPct > threshold * 2 ? 'sharp' : 'mild';

  return {
    isSpike: true,
    direction,
    deviationPct: Math.round(deviationPct),
    severity,
  };
}

/**
 * Map common metric IDs used in panels to MetricType enum values.
 */
export function resolveMetricType(id: string): MetricType {
  const map: Record<string, MetricType> = {
    hemoglobin: 'hemoglobin',
    hba1c: 'hba1c',
    glucose: 'glucose',
    cholesterol: 'cholesterol',
    sodium: 'sodium',
    potassium: 'potassium',
    chloride: 'chloride',
    calcium: 'calcium',
    magnesium: 'magnesium',
    heart_rate: 'heart_rate',
    respiratory_rate: 'respiratory_rate',
    spo2: 'spo2',
    temperature: 'temperature',
    blood_pressure_systolic: 'blood_pressure_systolic',
    blood_pressure_diastolic: 'blood_pressure_diastolic',
  };
  return map[id] || 'heart_rate';
}
