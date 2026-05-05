/**
 * Validation and Analysis Utilities for Calibration
 * Implements Bland-Altman analysis and error metrics
 */

import { calculateBlandAltmanMetrics } from '../blandAltmanCalculations';

export interface ValidationResult {
  bias: number;
  rmse: number;
  mae: number;
  r2: number;
  blandAltman: {
    meanDifference: number;
    stdDifference: number;
    upperLoa: number;
    lowerLoa: number;
    correlationCoefficient: number;
  };
  subgroupAnalysis?: {
    byAge?: Record<string, { bias: number; rmse: number }>;
    bySkinTone?: Record<string, { bias: number; rmse: number }>;
    byLighting?: Record<string, { bias: number; rmse: number }>;
  };
}

/**
 * Perform comprehensive validation analysis
 */
export function validateCalibration(
  predictions: number[],
  groundTruth: number[],
  metadata?: {
    age?: number[];
    skinTone?: string[];
    lighting?: number[];
  }
): ValidationResult {
  if (predictions.length !== groundTruth.length || predictions.length === 0) {
    throw new Error('Predictions and ground truth must have the same non-zero length');
  }

  // Calculate basic error metrics
  const bias = calculateBias(predictions, groundTruth);
  const rmse = calculateRMSE(predictions, groundTruth);
  const mae = calculateMAE(predictions, groundTruth);
  const r2 = calculateR2(predictions, groundTruth);

  // Bland-Altman analysis
  const blandAltmanMetrics = calculateBlandAltmanMetrics(predictions, groundTruth);

  // Subgroup analysis if metadata provided
  const subgroupAnalysis = metadata ? performSubgroupAnalysis(predictions, groundTruth, metadata) : undefined;

  return {
    bias,
    rmse,
    mae,
    r2,
    blandAltman: {
      meanDifference: blandAltmanMetrics.mean_difference,
      stdDifference: blandAltmanMetrics.std_difference,
      upperLoa: blandAltmanMetrics.upper_loa,
      lowerLoa: blandAltmanMetrics.lower_loa,
      correlationCoefficient: blandAltmanMetrics.correlation_coefficient
    },
    subgroupAnalysis
  };
}

/**
 * Calculate bias (mean error)
 */
function calculateBias(predictions: number[], groundTruth: number[]): number {
  const errors = predictions.map((pred, i) => pred - groundTruth[i]);
  return errors.reduce((sum, err) => sum + err, 0) / errors.length;
}

/**
 * Calculate Root Mean Square Error
 */
function calculateRMSE(predictions: number[], groundTruth: number[]): number {
  const squaredErrors = predictions.map((pred, i) => Math.pow(pred - groundTruth[i], 2));
  const mse = squaredErrors.reduce((sum, se) => sum + se, 0) / squaredErrors.length;
  return Math.sqrt(mse);
}

/**
 * Calculate Mean Absolute Error
 */
function calculateMAE(predictions: number[], groundTruth: number[]): number {
  const absErrors = predictions.map((pred, i) => Math.abs(pred - groundTruth[i]));
  return absErrors.reduce((sum, ae) => sum + ae, 0) / absErrors.length;
}

/**
 * Calculate R² (coefficient of determination)
 */
function calculateR2(predictions: number[], groundTruth: number[]): number {
  const meanTruth = groundTruth.reduce((sum, val) => sum + val, 0) / groundTruth.length;
  
  const ssTotal = groundTruth.reduce((sum, val) => sum + Math.pow(val - meanTruth, 2), 0);
  const ssResidual = predictions.reduce((sum, pred, i) => sum + Math.pow(groundTruth[i] - pred, 2), 0);
  
  return 1 - (ssResidual / ssTotal);
}

/**
 * Perform subgroup analysis
 */
function performSubgroupAnalysis(
  predictions: number[],
  groundTruth: number[],
  metadata: {
    age?: number[];
    skinTone?: string[];
    lighting?: number[];
  }
): {
  byAge?: Record<string, { bias: number; rmse: number }>;
  bySkinTone?: Record<string, { bias: number; rmse: number }>;
  byLighting?: Record<string, { bias: number; rmse: number }>;
} {
  const result: any = {};

  // Age subgroups
  if (metadata.age && metadata.age.length === predictions.length) {
    result.byAge = analyzeByAge(predictions, groundTruth, metadata.age);
  }

  // Skin tone subgroups
  if (metadata.skinTone && metadata.skinTone.length === predictions.length) {
    result.bySkinTone = analyzeByCategory(predictions, groundTruth, metadata.skinTone);
  }

  // Lighting subgroups
  if (metadata.lighting && metadata.lighting.length === predictions.length) {
    result.byLighting = analyzeByLighting(predictions, groundTruth, metadata.lighting);
  }

  return result;
}

/**
 * Analyze by age groups
 */
function analyzeByAge(
  predictions: number[],
  groundTruth: number[],
  ages: number[]
): Record<string, { bias: number; rmse: number }> {
  const groups: Record<string, { preds: number[]; truths: number[] }> = {
    '<30': { preds: [], truths: [] },
    '30-50': { preds: [], truths: [] },
    '50-70': { preds: [], truths: [] },
    '>70': { preds: [], truths: [] }
  };

  ages.forEach((age, i) => {
    const group = age < 30 ? '<30' : age <= 50 ? '30-50' : age <= 70 ? '50-70' : '>70';
    groups[group].preds.push(predictions[i]);
    groups[group].truths.push(groundTruth[i]);
  });

  const results: Record<string, { bias: number; rmse: number }> = {};
  Object.entries(groups).forEach(([group, data]) => {
    if (data.preds.length > 0) {
      results[group] = {
        bias: calculateBias(data.preds, data.truths),
        rmse: calculateRMSE(data.preds, data.truths)
      };
    }
  });

  return results;
}

/**
 * Analyze by categorical variable
 */
function analyzeByCategory(
  predictions: number[],
  groundTruth: number[],
  categories: string[]
): Record<string, { bias: number; rmse: number }> {
  const groups: Record<string, { preds: number[]; truths: number[] }> = {};

  categories.forEach((cat, i) => {
    if (!groups[cat]) {
      groups[cat] = { preds: [], truths: [] };
    }
    groups[cat].preds.push(predictions[i]);
    groups[cat].truths.push(groundTruth[i]);
  });

  const results: Record<string, { bias: number; rmse: number }> = {};
  Object.entries(groups).forEach(([cat, data]) => {
    if (data.preds.length > 0) {
      results[cat] = {
        bias: calculateBias(data.preds, data.truths),
        rmse: calculateRMSE(data.preds, data.truths)
      };
    }
  });

  return results;
}

/**
 * Analyze by lighting conditions
 */
function analyzeByLighting(
  predictions: number[],
  groundTruth: number[],
  lighting: number[]
): Record<string, { bias: number; rmse: number }> {
  const groups: Record<string, { preds: number[]; truths: number[] }> = {
    'Poor (<200)': { preds: [], truths: [] },
    'Moderate (200-500)': { preds: [], truths: [] },
    'Good (500-800)': { preds: [], truths: [] },
    'Excellent (>800)': { preds: [], truths: [] }
  };

  lighting.forEach((lux, i) => {
    const group = lux < 200 ? 'Poor (<200)' 
                : lux < 500 ? 'Moderate (200-500)' 
                : lux < 800 ? 'Good (500-800)' 
                : 'Excellent (>800)';
    groups[group].preds.push(predictions[i]);
    groups[group].truths.push(groundTruth[i]);
  });

  const results: Record<string, { bias: number; rmse: number }> = {};
  Object.entries(groups).forEach(([group, data]) => {
    if (data.preds.length > 0) {
      results[group] = {
        bias: calculateBias(data.preds, data.truths),
        rmse: calculateRMSE(data.preds, data.truths)
      };
    }
  });

  return results;
}

/**
 * Fit linear regression to determine calibration coefficients
 */
export function fitCalibrationModel(
  predictions: number[],
  groundTruth: number[]
): { alpha: number; beta: number; r2: number } {
  if (predictions.length !== groundTruth.length || predictions.length === 0) {
    throw new Error('Invalid input data');
  }

  const n = predictions.length;
  const meanPred = predictions.reduce((sum, val) => sum + val, 0) / n;
  const meanTruth = groundTruth.reduce((sum, val) => sum + val, 0) / n;

  // Calculate beta (slope)
  const numerator = predictions.reduce((sum, pred, i) => 
    sum + (pred - meanPred) * (groundTruth[i] - meanTruth), 0
  );
  const denominator = predictions.reduce((sum, pred) => 
    sum + Math.pow(pred - meanPred, 2), 0
  );

  const beta = numerator / denominator;
  const alpha = meanTruth - beta * meanPred;

  // Calculate R²
  const r2 = calculateR2(
    predictions.map(pred => alpha + beta * pred),
    groundTruth
  );

  return { alpha, beta, r2 };
}
