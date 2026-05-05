/**
 * Drift Detection Service
 * 
 * Monitors feature distributions over time.
 * If drift detected: freeze auto-corrections, increase suppression, flag cause.
 */

export interface MetricSnapshot {
  timestamp: string;
  value: number;
}

export interface DriftReport {
  parameter: string;
  driftDetected: boolean;
  driftMagnitude: number;
  possibleCause: string | null;
  recommendedAction: string;
  frozenAutoCorrections: boolean;
  baselineMean: number;
  recentMean: number;
  zScore: number;
}

/**
 * Compute mean and standard deviation for a set of values.
 */
function computeStats(values: number[]): { mean: number; std: number } {
  if (values.length === 0) return { mean: 0, std: 0 };
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return { mean, std: Math.sqrt(variance) };
}

/**
 * Detect drift by comparing recent distribution against baseline.
 * Uses z-score of the mean shift.
 */
export function detectDrift(
  parameter: string,
  baseline: MetricSnapshot[],
  recent: MetricSnapshot[],
  driftThreshold: number = 2.0 // z-score threshold
): DriftReport {
  const baselineValues = baseline.map(s => s.value);
  const recentValues = recent.map(s => s.value);

  const baseStats = computeStats(baselineValues);
  const recentStats = computeStats(recentValues);

  // Z-score of the mean difference
  const zScore = baseStats.std > 0
    ? Math.abs(recentStats.mean - baseStats.mean) / baseStats.std
    : 0;

  const driftDetected = zScore >= driftThreshold;
  const driftMagnitude = zScore;

  let possibleCause: string | null = null;
  let recommendedAction = 'Continue monitoring';

  if (driftDetected) {
    // Heuristic cause identification
    if (zScore > 4) {
      possibleCause = 'Major distribution shift — possible sensor change or software release';
      recommendedAction = 'Freeze all auto-corrections. Investigate root cause. Increase suppression thresholds.';
    } else if (zScore > 3) {
      possibleCause = 'Significant drift — possible population shift or environmental change';
      recommendedAction = 'Freeze auto-corrections. Review recent releases.';
    } else {
      possibleCause = 'Moderate drift — possible seasonal or gradual change';
      recommendedAction = 'Monitor closely. Consider increasing suppression thresholds.';
    }
  }

  return {
    parameter,
    driftDetected,
    driftMagnitude,
    possibleCause,
    recommendedAction,
    frozenAutoCorrections: driftDetected,
    baselineMean: baseStats.mean,
    recentMean: recentStats.mean,
    zScore,
  };
}

/**
 * Run drift detection across multiple parameters.
 */
export function detectMultiParameterDrift(
  data: Record<string, { baseline: MetricSnapshot[]; recent: MetricSnapshot[] }>,
  driftThreshold: number = 2.0
): DriftReport[] {
  return Object.entries(data).map(([param, { baseline, recent }]) =>
    detectDrift(param, baseline, recent, driftThreshold)
  );
}
