/**
 * Principle #7: Range Expansion & Calibration
 * 
 * Detect and correct range compression:
 * - If prediction variance << target variance → apply monotonic calibration
 * - Use isotonic or quantile-based mapping
 * 
 * Rule: Prediction variance must reasonably track physiological variance.
 */

import type {
  RangeCalibrationResult,
  RangeCalibrationConfig,
  CalibrationMethod
} from '@/types/clinicalResponsibility';

// Default configuration
export const DEFAULT_RANGE_CALIBRATION_CONFIG: RangeCalibrationConfig = {
  varianceRatioMin: 0.3, // Below this → compressed
  varianceRatioMax: 3.0, // Above this → inflated
  preferredMethod: 'isotonic'
};

/**
 * Calculate variance of an array
 */
function calculateVariance(values: number[]): number {
  if (values.length < 2) return 0;
  
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
  return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * Calculate range (min, max) of values
 */
function calculateRange(values: number[]): { min: number; max: number } {
  if (values.length === 0) return { min: 0, max: 0 };
  return {
    min: Math.min(...values),
    max: Math.max(...values)
  };
}

/**
 * Apply isotonic regression calibration
 * Ensures monotonicity while expanding range
 */
function applyIsotonicCalibration(
  predictions: number[],
  targets: number[]
): number[] {
  if (predictions.length !== targets.length || predictions.length === 0) {
    return predictions;
  }
  
  // Sort by predictions
  const pairs = predictions.map((pred, i) => ({ pred, target: targets[i] }));
  pairs.sort((a, b) => a.pred - b.pred);
  
  // Pool Adjacent Violators Algorithm (simplified)
  const calibrated: number[] = [];
  let i = 0;
  
  while (i < pairs.length) {
    let j = i;
    let sum = pairs[i].target;
    let count = 1;
    
    // Find blocks that need pooling
    while (j + 1 < pairs.length && pairs[j + 1].target < sum / count) {
      j++;
      sum += pairs[j].target;
      count++;
    }
    
    // Assign pooled average to block
    const avg = sum / count;
    for (let k = i; k <= j; k++) {
      calibrated.push(avg);
    }
    
    i = j + 1;
  }
  
  // Reorder back to original order
  const result = new Array(predictions.length);
  const sortedIndices = predictions
    .map((_, i) => i)
    .sort((a, b) => predictions[a] - predictions[b]);
  
  for (let i = 0; i < sortedIndices.length; i++) {
    result[sortedIndices[i]] = calibrated[i];
  }
  
  return result;
}

/**
 * Apply quantile-based calibration
 * Maps prediction quantiles to target quantiles
 */
function applyQuantileCalibration(
  predictions: number[],
  targets: number[]
): number[] {
  if (predictions.length !== targets.length || predictions.length === 0) {
    return predictions;
  }
  
  // Sort both arrays to get quantile mapping
  const sortedPreds = [...predictions].sort((a, b) => a - b);
  const sortedTargets = [...targets].sort((a, b) => a - b);
  
  // For each prediction, find its quantile position and map to target quantile
  return predictions.map(pred => {
    // Find quantile position of prediction
    const predRank = sortedPreds.filter(p => p <= pred).length - 1;
    const quantile = predRank / (predictions.length - 1);
    
    // Map to target value at same quantile
    const targetIdx = Math.round(quantile * (targets.length - 1));
    return sortedTargets[targetIdx];
  });
}

/**
 * Apply linear scaling calibration
 */
function applyLinearCalibration(
  predictions: number[],
  targets: number[]
): number[] {
  if (predictions.length !== targets.length || predictions.length === 0) {
    return predictions;
  }
  
  const predRange = calculateRange(predictions);
  const targetRange = calculateRange(targets);
  
  const predSpan = predRange.max - predRange.min;
  const targetSpan = targetRange.max - targetRange.min;
  
  if (predSpan === 0) return predictions;
  
  // Scale predictions to match target range
  return predictions.map(pred => {
    const normalized = (pred - predRange.min) / predSpan;
    return targetRange.min + normalized * targetSpan;
  });
}

/**
 * Apply calibration based on method
 */
function applyCalibration(
  predictions: number[],
  targets: number[],
  method: CalibrationMethod
): number[] {
  switch (method) {
    case 'isotonic':
      return applyIsotonicCalibration(predictions, targets);
    case 'quantile':
      return applyQuantileCalibration(predictions, targets);
    case 'linear':
      return applyLinearCalibration(predictions, targets);
    default:
      return predictions;
  }
}

/**
 * Main range calibration function
 */
export function calibrateRange(
  predictions: number[],
  targets: number[],
  config: RangeCalibrationConfig = DEFAULT_RANGE_CALIBRATION_CONFIG
): RangeCalibrationResult & { calibratedPredictions: number[] } {
  const auditLog: string[] = [];
  const timestamp = new Date().toISOString();
  
  auditLog.push(`[${timestamp}] Range calibration started`);
  auditLog.push(`[${timestamp}] Samples: ${predictions.length}`);
  
  // Calculate variances
  const predictionVariance = calculateVariance(predictions);
  const targetVariance = calculateVariance(targets);
  
  auditLog.push(`[${timestamp}] Prediction variance: ${predictionVariance.toFixed(4)}`);
  auditLog.push(`[${timestamp}] Target variance: ${targetVariance.toFixed(4)}`);
  
  // Calculate variance ratio
  const varianceRatio = targetVariance > 0 ? predictionVariance / targetVariance : 1;
  auditLog.push(`[${timestamp}] Variance ratio: ${varianceRatio.toFixed(4)}`);
  
  // Determine if range is compressed
  const isCompressed = varianceRatio < config.varianceRatioMin;
  const isInflated = varianceRatio > config.varianceRatioMax;
  
  if (isCompressed) {
    auditLog.push(`[${timestamp}] DETECTED: Range compression (ratio < ${config.varianceRatioMin})`);
  }
  if (isInflated) {
    auditLog.push(`[${timestamp}] DETECTED: Range inflation (ratio > ${config.varianceRatioMax})`);
  }
  
  // Get pre-calibration range
  const preCalibrationRange = calculateRange(predictions);
  auditLog.push(`[${timestamp}] Pre-calibration range: [${preCalibrationRange.min.toFixed(2)}, ${preCalibrationRange.max.toFixed(2)}]`);
  
  // Apply calibration if needed
  let calibratedPredictions = predictions;
  let calibrationApplied = false;
  let calibrationMethod: CalibrationMethod | null = null;
  
  if (isCompressed || isInflated) {
    calibrationMethod = config.preferredMethod;
    calibratedPredictions = applyCalibration(predictions, targets, calibrationMethod);
    calibrationApplied = true;
    
    auditLog.push(`[${timestamp}] Calibration applied: ${calibrationMethod}`);
  }
  
  // Get post-calibration range
  const postCalibrationRange = calculateRange(calibratedPredictions);
  auditLog.push(`[${timestamp}] Post-calibration range: [${postCalibrationRange.min.toFixed(2)}, ${postCalibrationRange.max.toFixed(2)}]`);
  
  auditLog.push(`[${timestamp}] Range calibration completed`);
  
  return {
    isCompressed,
    predictionVariance,
    targetVariance,
    varianceRatio,
    calibrationApplied,
    calibrationMethod,
    preCalibrationRange,
    postCalibrationRange,
    calibratedPredictions,
    auditLog
  };
}

/**
 * Quick check if range calibration is needed
 */
export function needsRangeCalibration(
  predictions: number[],
  targets: number[],
  config: RangeCalibrationConfig = DEFAULT_RANGE_CALIBRATION_CONFIG
): boolean {
  const predVariance = calculateVariance(predictions);
  const targetVariance = calculateVariance(targets);
  
  if (targetVariance === 0) return false;
  
  const ratio = predVariance / targetVariance;
  return ratio < config.varianceRatioMin || ratio > config.varianceRatioMax;
}

/**
 * Get calibration recommendation
 */
export function getCalibrationRecommendation(
  predictions: number[],
  targets: number[]
): { needed: boolean; method: CalibrationMethod; reason: string } {
  const predVariance = calculateVariance(predictions);
  const targetVariance = calculateVariance(targets);
  
  if (targetVariance === 0) {
    return { needed: false, method: 'linear', reason: 'Target has no variance' };
  }
  
  const ratio = predVariance / targetVariance;
  
  if (ratio < 0.3) {
    return {
      needed: true,
      method: 'isotonic',
      reason: `Severe range compression (ratio: ${ratio.toFixed(2)}) - isotonic recommended`
    };
  }
  
  if (ratio < 0.5) {
    return {
      needed: true,
      method: 'quantile',
      reason: `Moderate range compression (ratio: ${ratio.toFixed(2)}) - quantile recommended`
    };
  }
  
  if (ratio > 3.0) {
    return {
      needed: true,
      method: 'linear',
      reason: `Range inflation (ratio: ${ratio.toFixed(2)}) - linear scaling recommended`
    };
  }
  
  return { needed: false, method: 'linear', reason: 'Variance ratio acceptable' };
}
