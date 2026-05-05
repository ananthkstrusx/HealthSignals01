/**
 * AcuVital One — Self-Calibration Engine
 * 
 * After 20+ scans, computes user-specific baselines from historical scan data.
 * baseline = median(last_20_scans) per metric
 * Blend: estimate = 0.7 × signal + 0.3 × baseline
 * Does NOT override explicit clinical calibration anchors.
 */

const SELF_CALIBRATION_THRESHOLD = 20;
const MAX_HISTORY = 50;
const SIGNAL_WEIGHT = 0.70;
const BASELINE_WEIGHT = 0.30;

export interface SelfCalibrationBaseline {
  heartRate: number | null;
  systolicBp: number | null;
  diastolicBp: number | null;
  respiratoryRate: number | null;
  spo2: number | null;
  scanCount: number;
  lastUpdated: Date;
}

export interface SelfCalibrationResult {
  isActive: boolean;
  baseline: SelfCalibrationBaseline | null;
  blendedValue: number | null;
}

// Module-level scan history per user (keyed by metric)
const scanHistories: Record<string, number[]> = {};

/**
 * Record a scan value for self-calibration history.
 */
export function recordScanValue(metricKey: string, value: number | null): void {
  if (value === null || isNaN(value)) return;

  if (!scanHistories[metricKey]) {
    scanHistories[metricKey] = [];
  }

  scanHistories[metricKey].push(value);

  // Keep bounded
  if (scanHistories[metricKey].length > MAX_HISTORY) {
    scanHistories[metricKey] = scanHistories[metricKey].slice(-MAX_HISTORY);
  }
}

/**
 * Get the self-calibration baseline for a metric.
 * Returns null if not enough scans have been collected.
 */
export function getSelfCalibrationBaseline(metricKey: string): number | null {
  const history = scanHistories[metricKey];
  if (!history || history.length < SELF_CALIBRATION_THRESHOLD) return null;

  // Use last 20 scans for baseline
  const recent = history.slice(-SELF_CALIBRATION_THRESHOLD);
  const sorted = [...recent].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)]; // Median
}

/**
 * Apply self-calibration blending to a signal-derived estimate.
 * Only applies if enough scan history exists AND no clinical anchor is present.
 * 
 * @param metricKey - Metric identifier (e.g., 'heartRate', 'systolicBp')
 * @param signalEstimate - The current signal-derived estimate
 * @param hasClinicalAnchor - Whether a clinical calibration anchor exists (overrides self-cal)
 * @returns Blended estimate or original if self-cal not active
 */
export function applySelfCalibration(
  metricKey: string,
  signalEstimate: number,
  hasClinicalAnchor: boolean
): SelfCalibrationResult {
  // Never override clinical anchors
  if (hasClinicalAnchor) {
    return { isActive: false, baseline: null, blendedValue: signalEstimate };
  }

  const baseline = getSelfCalibrationBaseline(metricKey);
  if (baseline === null) {
    return { isActive: false, baseline: null, blendedValue: signalEstimate };
  }

  const blendedValue = SIGNAL_WEIGHT * signalEstimate + BASELINE_WEIGHT * baseline;

  return {
    isActive: true,
    baseline: {
      heartRate: metricKey === 'heartRate' ? baseline : null,
      systolicBp: metricKey === 'systolicBp' ? baseline : null,
      diastolicBp: metricKey === 'diastolicBp' ? baseline : null,
      respiratoryRate: metricKey === 'respiratoryRate' ? baseline : null,
      spo2: metricKey === 'spo2' ? baseline : null,
      scanCount: scanHistories[metricKey]?.length || 0,
      lastUpdated: new Date(),
    },
    blendedValue,
  };
}

/**
 * Get the scan count for a metric (for UI progress display).
 */
export function getSelfCalibrationProgress(metricKey: string): {
  scansRecorded: number;
  threshold: number;
  isReady: boolean;
} {
  const count = scanHistories[metricKey]?.length || 0;
  return {
    scansRecorded: count,
    threshold: SELF_CALIBRATION_THRESHOLD,
    isReady: count >= SELF_CALIBRATION_THRESHOLD,
  };
}

/**
 * Clear self-calibration history (e.g., when user resets calibration).
 */
export function clearSelfCalibrationHistory(metricKey?: string): void {
  if (metricKey) {
    delete scanHistories[metricKey];
  } else {
    Object.keys(scanHistories).forEach((key) => delete scanHistories[key]);
  }
}
