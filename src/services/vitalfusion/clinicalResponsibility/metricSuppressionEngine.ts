/**
 * Principle #8: Metric Computation Rules
 * 
 * Compute R² ONLY when ALL conditions are met:
 * - Adequate SQI
 * - Correct task framing (regression-valid parameter)
 * - Stratified population
 * - Temporal alignment with reference
 * - Within physiological operating range
 * 
 * If conditions fail: Suppress R², report alternative reliability metrics.
 */

import type {
  MetricValidationResult,
  MetricGate,
  MetricComputationConfig
} from '@/types/clinicalResponsibility';

// Default configuration
export const DEFAULT_METRIC_COMPUTATION_CONFIG: MetricComputationConfig = {
  sqiThreshold: 60,
  temporalAlignmentMaxDriftMs: 5000, // 5 seconds
  physiologicalRanges: {
    heartRate: { min: 40, max: 200 },
    systolicBP: { min: 70, max: 200 },
    diastolicBP: { min: 40, max: 130 },
    spo2: { min: 70, max: 100 },
    respiratoryRate: { min: 8, max: 40 },
    bloodGlucose: { min: 40, max: 400 },
    hemoglobin: { min: 5, max: 20 },
    hba1c: { min: 4, max: 15 },
    cholesterol: { min: 100, max: 400 },
    temperature: { min: 35, max: 42 }
  }
};

/**
 * Calculate R² coefficient of determination
 */
function calculateR2(predictions: number[], targets: number[]): number {
  if (predictions.length !== targets.length || predictions.length < 2) {
    return 0;
  }
  
  const n = predictions.length;
  const meanTarget = targets.reduce((a, b) => a + b, 0) / n;
  
  // Total sum of squares
  const ssTot = targets.reduce((sum, t) => sum + Math.pow(t - meanTarget, 2), 0);
  
  // Residual sum of squares
  const ssRes = predictions.reduce((sum, p, i) => sum + Math.pow(targets[i] - p, 2), 0);
  
  if (ssTot === 0) return 0;
  
  return 1 - (ssRes / ssTot);
}

/**
 * Calculate Mean Absolute Error
 */
function calculateMAE(predictions: number[], targets: number[]): number {
  if (predictions.length !== targets.length || predictions.length === 0) return Infinity;
  
  const sum = predictions.reduce((acc, pred, i) => acc + Math.abs(pred - targets[i]), 0);
  return sum / predictions.length;
}

/**
 * Calculate Mean Absolute Percentage Error
 */
function calculateMAPE(predictions: number[], targets: number[]): number {
  if (predictions.length !== targets.length || predictions.length === 0) return Infinity;
  
  const validPairs = targets.filter(t => t !== 0);
  if (validPairs.length === 0) return Infinity;
  
  let sum = 0;
  let count = 0;
  
  for (let i = 0; i < predictions.length; i++) {
    if (targets[i] !== 0) {
      sum += Math.abs((targets[i] - predictions[i]) / targets[i]);
      count++;
    }
  }
  
  return (sum / count) * 100;
}

/**
 * Calculate coverage (% of predictions within acceptable error)
 */
function calculateCoverage(
  predictions: number[],
  targets: number[],
  acceptableErrorPct: number = 15
): number {
  if (predictions.length !== targets.length || predictions.length === 0) return 0;
  
  let withinRange = 0;
  
  for (let i = 0; i < predictions.length; i++) {
    const error = Math.abs(predictions[i] - targets[i]);
    const errorPct = targets[i] !== 0 ? (error / targets[i]) * 100 : 0;
    if (errorPct <= acceptableErrorPct) withinRange++;
  }
  
  return withinRange / predictions.length;
}

/**
 * Calculate Expected Calibration Error
 */
function calculateECE(
  predictions: number[],
  confidences: number[],
  targets: number[],
  bins: number = 10
): number {
  if (predictions.length === 0) return 1;
  
  const binSize = 1 / bins;
  let ece = 0;
  
  for (let b = 0; b < bins; b++) {
    const binLow = b * binSize;
    const binHigh = (b + 1) * binSize;
    
    // Get samples in this bin
    const binIndices: number[] = [];
    for (let i = 0; i < confidences.length; i++) {
      if (confidences[i] >= binLow && confidences[i] < binHigh) {
        binIndices.push(i);
      }
    }
    
    if (binIndices.length === 0) continue;
    
    // Calculate accuracy in this bin (% within 10% of target)
    let accurate = 0;
    for (const idx of binIndices) {
      const error = Math.abs(predictions[idx] - targets[idx]) / targets[idx];
      if (error <= 0.1) accurate++;
    }
    const binAccuracy = accurate / binIndices.length;
    
    // Average confidence in bin
    const binConfidence = binIndices.reduce((sum, idx) => sum + confidences[idx], 0) / binIndices.length;
    
    // Add to ECE
    ece += (binIndices.length / predictions.length) * Math.abs(binAccuracy - binConfidence);
  }
  
  return ece;
}

interface ValidationInput {
  sqi: number;
  isRegressionValid: boolean;
  isStratified: boolean;
  temporalDriftMs: number;
  predictions: number[];
  targets: number[];
  parameterName: string;
  confidences?: number[];
}

/**
 * Main metric validation function
 */
export function validateMetrics(
  input: ValidationInput,
  config: MetricComputationConfig = DEFAULT_METRIC_COMPUTATION_CONFIG
): MetricValidationResult {
  const auditLog: string[] = [];
  const timestamp = new Date().toISOString();
  
  auditLog.push(`[${timestamp}] Metric validation started for: ${input.parameterName}`);
  
  // Gate 1: Adequate SQI
  const sqiGate: MetricGate = {
    name: 'Adequate SQI',
    passed: input.sqi >= config.sqiThreshold,
    reason: input.sqi >= config.sqiThreshold 
      ? `SQI ${input.sqi} ≥ threshold ${config.sqiThreshold}`
      : `SQI ${input.sqi} < threshold ${config.sqiThreshold}`
  };
  auditLog.push(`[${timestamp}] Gate 1 (SQI): ${sqiGate.passed ? 'PASSED' : 'FAILED'} - ${sqiGate.reason}`);
  
  // Gate 2: Correct task framing
  const taskFramingGate: MetricGate = {
    name: 'Correct Task Framing',
    passed: input.isRegressionValid,
    reason: input.isRegressionValid 
      ? 'Regression is valid for this parameter'
      : 'Regression not valid - should use interval/ordinal output'
  };
  auditLog.push(`[${timestamp}] Gate 2 (Task Framing): ${taskFramingGate.passed ? 'PASSED' : 'FAILED'} - ${taskFramingGate.reason}`);
  
  // Gate 3: Stratified population
  const stratificationGate: MetricGate = {
    name: 'Stratified Population',
    passed: input.isStratified,
    reason: input.isStratified
      ? 'Population properly stratified'
      : 'Global metrics computed across mixed populations - INVALID'
  };
  auditLog.push(`[${timestamp}] Gate 3 (Stratification): ${stratificationGate.passed ? 'PASSED' : 'FAILED'} - ${stratificationGate.reason}`);
  
  // Gate 4: Temporal alignment
  const temporalGate: MetricGate = {
    name: 'Temporal Alignment',
    passed: input.temporalDriftMs <= config.temporalAlignmentMaxDriftMs,
    reason: input.temporalDriftMs <= config.temporalAlignmentMaxDriftMs
      ? `Temporal drift ${input.temporalDriftMs}ms within ${config.temporalAlignmentMaxDriftMs}ms limit`
      : `Temporal drift ${input.temporalDriftMs}ms exceeds ${config.temporalAlignmentMaxDriftMs}ms limit`
  };
  auditLog.push(`[${timestamp}] Gate 4 (Temporal): ${temporalGate.passed ? 'PASSED' : 'FAILED'} - ${temporalGate.reason}`);
  
  // Gate 5: Physiological range
  const paramRanges = config.physiologicalRanges[input.parameterName];
  let rangeGatePassed = true;
  let rangeGateReason = 'All values within physiological range';
  
  if (paramRanges) {
    const outOfRange = input.predictions.filter(
      p => p < paramRanges.min || p > paramRanges.max
    );
    if (outOfRange.length > 0) {
      rangeGatePassed = false;
      rangeGateReason = `${outOfRange.length} predictions outside range [${paramRanges.min}, ${paramRanges.max}]`;
    }
  }
  
  const rangeGate: MetricGate = {
    name: 'Physiological Range',
    passed: rangeGatePassed,
    reason: rangeGateReason
  };
  auditLog.push(`[${timestamp}] Gate 5 (Range): ${rangeGate.passed ? 'PASSED' : 'FAILED'} - ${rangeGate.reason}`);
  
  // Check if all gates passed
  const allGatesPassed = sqiGate.passed && taskFramingGate.passed && 
    stratificationGate.passed && temporalGate.passed && rangeGate.passed;
  
  auditLog.push(`[${timestamp}] All gates passed: ${allGatesPassed}`);
  
  // Calculate R² only if all gates pass
  let r2Value: number | null = null;
  let suppressionReason: string | null = null;
  
  if (allGatesPassed) {
    r2Value = calculateR2(input.predictions, input.targets);
    auditLog.push(`[${timestamp}] R² computed: ${r2Value.toFixed(4)}`);
  } else {
    suppressionReason = [
      !sqiGate.passed && 'Inadequate SQI',
      !taskFramingGate.passed && 'Invalid task framing',
      !stratificationGate.passed && 'Unstratified population',
      !temporalGate.passed && 'Temporal misalignment',
      !rangeGate.passed && 'Out of physiological range'
    ].filter(Boolean).join(', ');
    
    auditLog.push(`[${timestamp}] R² SUPPRESSED: ${suppressionReason}`);
  }
  
  // Always calculate alternative metrics
  const mae = calculateMAE(input.predictions, input.targets);
  const mape = calculateMAPE(input.predictions, input.targets);
  const coverage = calculateCoverage(input.predictions, input.targets);
  const calibrationError = input.confidences 
    ? calculateECE(input.predictions, input.confidences, input.targets)
    : 0;
  
  auditLog.push(`[${timestamp}] Alternative metrics - MAE: ${mae.toFixed(2)}, MAPE: ${mape.toFixed(1)}%, Coverage: ${(coverage * 100).toFixed(1)}%`);
  auditLog.push(`[${timestamp}] Metric validation completed`);
  
  return {
    r2Computable: allGatesPassed,
    gates: {
      adequateSQI: sqiGate,
      correctTaskFraming: taskFramingGate,
      stratifiedPopulation: stratificationGate,
      temporalAlignment: temporalGate,
      physiologicalRange: rangeGate
    },
    allGatesPassed,
    r2Value,
    alternativeMetrics: {
      mae,
      mape,
      coverage,
      calibrationError
    },
    suppressionReason,
    auditLog
  };
}

/**
 * Quick check if R² is computable for a parameter
 */
export function isR2Computable(
  sqi: number,
  isRegressionValid: boolean,
  isStratified: boolean,
  temporalDriftMs: number,
  config: MetricComputationConfig = DEFAULT_METRIC_COMPUTATION_CONFIG
): boolean {
  return (
    sqi >= config.sqiThreshold &&
    isRegressionValid &&
    isStratified &&
    temporalDriftMs <= config.temporalAlignmentMaxDriftMs
  );
}

/**
 * Get the primary reliability metric to display
 */
export function getPrimaryReliabilityMetric(result: MetricValidationResult): {
  name: string;
  value: string;
  interpretation: string;
} {
  if (result.r2Value !== null) {
    const interpretation = result.r2Value >= 0.8 ? 'High' :
                          result.r2Value >= 0.5 ? 'Moderate' : 'Low';
    return {
      name: 'R² (Coefficient of Determination)',
      value: result.r2Value.toFixed(3),
      interpretation
    };
  }
  
  // Fall back to coverage
  const coverage = result.alternativeMetrics.coverage;
  const interpretation = coverage >= 0.8 ? 'High' :
                        coverage >= 0.6 ? 'Moderate' : 'Low';
  return {
    name: 'Coverage (within 15% error)',
    value: `${(coverage * 100).toFixed(1)}%`,
    interpretation
  };
}
