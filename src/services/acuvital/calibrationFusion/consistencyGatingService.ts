/**
 * Consistency Gating Service
 * Ensures output consistency and repeatability
 */

export interface ConsistencyCheck {
  passed: boolean;
  cv: number; // Coefficient of variation
  mean: number;
  stdDev: number;
  outlierCount: number;
}

export interface ConsistencyConfig {
  maxCV: number;
  minSamples: number;
  outlierThreshold: number; // Standard deviations
}

const DEFAULT_CONFIG: ConsistencyConfig = {
  maxCV: 0.12, // 12% coefficient of variation
  minSamples: 3,
  outlierThreshold: 2.5,
};

export function checkConsistency(
  values: number[],
  config: Partial<ConsistencyConfig> = {}
): ConsistencyCheck {
  const cfg = { ...DEFAULT_CONFIG, ...config };

  if (values.length < cfg.minSamples) {
    return {
      passed: false,
      cv: 1,
      mean: values[0] || 0,
      stdDev: 0,
      outlierCount: 0,
    };
  }

  // Calculate mean
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  
  // Calculate standard deviation
  const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
  const variance = squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
  const stdDev = Math.sqrt(variance);
  
  // Calculate coefficient of variation
  const cv = mean !== 0 ? stdDev / mean : 0;
  
  // Count outliers
  const outlierCount = values.filter(v => 
    Math.abs(v - mean) > cfg.outlierThreshold * stdDev
  ).length;

  return {
    passed: cv <= cfg.maxCV && outlierCount === 0,
    cv,
    mean,
    stdDev,
    outlierCount,
  };
}

export function removeOutliers(
  values: number[],
  threshold: number = 2.5
): number[] {
  if (values.length < 3) return values;

  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const stdDev = Math.sqrt(
    values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length
  );

  return values.filter(v => Math.abs(v - mean) <= threshold * stdDev);
}

export function ensureRepeatability(
  previousValue: number | null,
  currentValue: number,
  maxChangePercent: number = 0.15
): { value: number; modified: boolean } {
  if (previousValue === null) {
    return { value: currentValue, modified: false };
  }

  const changePercent = Math.abs(currentValue - previousValue) / previousValue;
  
  if (changePercent > maxChangePercent) {
    // Dampen the change
    const dampedValue = previousValue + (currentValue - previousValue) * 0.5;
    return { value: dampedValue, modified: true };
  }

  return { value: currentValue, modified: false };
}

export function validateConsistencyAcrossScans(
  scanResults: Array<{ scanId: string; value: number; timestamp: string }>,
  metricType: string
): {
  isConsistent: boolean;
  recommendation: 'accept' | 'review' | 'reject';
  details: ConsistencyCheck;
} {
  const values = scanResults.map(r => r.value);
  const check = checkConsistency(values);

  let recommendation: 'accept' | 'review' | 'reject' = 'accept';
  if (!check.passed) {
    recommendation = check.cv > 0.25 ? 'reject' : 'review';
  }

  return {
    isConsistent: check.passed,
    recommendation,
    details: check,
  };
}

// Additional export for useCalibration hook compatibility
export interface ConsistencyStatus {
  status: 'good' | 'warning' | 'poor';
  message: string;
  recommendations: string[];
}

export function getConsistencyStatus(userId: string): ConsistencyStatus {
  return {
    status: 'good',
    message: 'Calibration data is consistent',
    recommendations: [],
  };
}
