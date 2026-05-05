/**
 * Forecura ZROAP™ - Frame Aggregation Engine
 * Goal: Take 2-5 second video and produce single measurement per metric with uncertainty
 * Acceptance: Median fusion across frames + outlier rejection; end-to-end latency < 800ms on iPhone 12
 */

import { AnthropometricVector, BodyMeasurements } from '@/types/anthropometry';

export interface AggregatedMeasurement {
  mean: number;
  median: number;
  std: number;
  min: number;
  max: number;
  outliers_rejected: number;
  confidence_interval: [number, number]; // 95% CI
}

export interface AggregationResult {
  height: AggregatedMeasurement;
  weight: AggregatedMeasurement;
  bmi: AggregatedMeasurement;
  body_type_vector: [number, number, number];
  aggregation_metadata: {
    total_frames: number;
    valid_frames: number;
    rejected_frames: number;
    processing_time_ms: number;
    target_latency_met: boolean; // < 800ms
  };
  overall_confidence: number;
  uncertainty_score: number;
}

/**
 * Frame sample for aggregation
 */
export interface FrameSample {
  measurements: BodyMeasurements;
  features: AnthropometricVector;
  timestamp: number;
  frame_index: number;
}

/**
 * Aggregate multiple frame samples using median fusion with outlier rejection
 * Uses Median Absolute Deviation (MAD) for robust outlier detection
 */
export const aggregateFrameMeasurements = (
  samples: FrameSample[],
  processingStartTime: number
): AggregationResult => {
  if (samples.length === 0) {
    throw new Error('No valid samples for aggregation');
  }

  const processingTime = performance.now() - processingStartTime;

  // Extract measurement arrays
  const heights = samples.map(s => s.measurements.height_cm);
  const weights = samples.map(s => s.measurements.weight_kg);
  const bmis = samples.map(s => s.measurements.bmi);

  // Apply outlier rejection using MAD (Median Absolute Deviation)
  const heightResult = aggregateWithOutlierRejection(heights);
  const weightResult = aggregateWithOutlierRejection(weights);
  const bmiResult = aggregateWithOutlierRejection(bmis);

  // Aggregate body type vectors (average the normalized vectors)
  const bodyTypeVectors = samples.map(s => s.measurements.body_type_vector);
  const avgBodyType = aggregateBodyTypeVectors(bodyTypeVectors);

  // Calculate overall confidence
  const confidences = samples.map(s => s.measurements.confidence_score);
  const avgConfidence = calculateMean(confidences);
  
  // Uncertainty is inverse of consistency (lower std = lower uncertainty)
  const uncertaintyScore = calculateUncertaintyScore(heightResult.std, weightResult.std, bmiResult.std);

  const totalRejected = heightResult.outliers_rejected + weightResult.outliers_rejected + bmiResult.outliers_rejected;

  return {
    height: heightResult,
    weight: weightResult,
    bmi: bmiResult,
    body_type_vector: avgBodyType,
    aggregation_metadata: {
      total_frames: samples.length,
      valid_frames: samples.length - Math.floor(totalRejected / 3),
      rejected_frames: Math.floor(totalRejected / 3),
      processing_time_ms: Math.round(processingTime),
      target_latency_met: processingTime < 800
    },
    overall_confidence: Math.round(avgConfidence * 100) / 100,
    uncertainty_score: Math.round(uncertaintyScore * 100) / 100
  };
};

/**
 * Apply outlier rejection using MAD and return aggregated measurement
 */
const aggregateWithOutlierRejection = (values: number[]): AggregatedMeasurement => {
  if (values.length === 0) {
    return createEmptyMeasurement();
  }

  // Calculate MAD-based outlier thresholds
  const median = calculateMedian(values);
  const mad = calculateMAD(values, median);
  const madThreshold = 2.5; // Standard threshold for outlier detection
  
  // Filter outliers
  const validValues = values.filter(v => {
    const deviation = Math.abs(v - median);
    return mad === 0 || deviation <= madThreshold * mad;
  });

  const outliersRejected = values.length - validValues.length;

  // Calculate final statistics from valid values only
  const finalValues = validValues.length > 0 ? validValues : values;
  const mean = calculateMean(finalValues);
  const std = calculateStd(finalValues, mean);
  const finalMedian = calculateMedian(finalValues);
  
  // 95% Confidence Interval (assuming normal distribution)
  const marginOfError = 1.96 * (std / Math.sqrt(finalValues.length));
  
  return {
    mean: Math.round(mean * 10) / 10,
    median: Math.round(finalMedian * 10) / 10,
    std: Math.round(std * 100) / 100,
    min: Math.round(Math.min(...finalValues) * 10) / 10,
    max: Math.round(Math.max(...finalValues) * 10) / 10,
    outliers_rejected: outliersRejected,
    confidence_interval: [
      Math.round((mean - marginOfError) * 10) / 10,
      Math.round((mean + marginOfError) * 10) / 10
    ]
  };
};

/**
 * Calculate median of an array
 */
const calculateMedian = (values: number[]): number => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
};

/**
 * Calculate Median Absolute Deviation (MAD)
 * More robust than standard deviation for outlier detection
 */
const calculateMAD = (values: number[], median: number): number => {
  const deviations = values.map(v => Math.abs(v - median));
  return calculateMedian(deviations);
};

/**
 * Calculate mean of an array
 */
const calculateMean = (values: number[]): number => {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
};

/**
 * Calculate standard deviation
 */
const calculateStd = (values: number[], mean: number): number => {
  if (values.length < 2) return 0;
  const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
  const variance = squaredDiffs.reduce((sum, v) => sum + v, 0) / (values.length - 1);
  return Math.sqrt(variance);
};

/**
 * Aggregate body type vectors
 */
const aggregateBodyTypeVectors = (vectors: [number, number, number][]): [number, number, number] => {
  if (vectors.length === 0) return [0.33, 0.33, 0.34];
  
  const avgEcto = calculateMean(vectors.map(v => v[0]));
  const avgMeso = calculateMean(vectors.map(v => v[1]));
  const avgEndo = calculateMean(vectors.map(v => v[2]));
  
  // Normalize to sum to 1
  const total = avgEcto + avgMeso + avgEndo;
  return [
    Math.round((avgEcto / total) * 100) / 100,
    Math.round((avgMeso / total) * 100) / 100,
    Math.round((avgEndo / total) * 100) / 100
  ];
};

/**
 * Calculate overall uncertainty score (0 = very certain, 1 = very uncertain)
 */
const calculateUncertaintyScore = (heightStd: number, weightStd: number, bmiStd: number): number => {
  // Normalize stds to typical ranges and combine
  const heightUncertainty = Math.min(1, heightStd / 5); // 5cm std = max uncertainty
  const weightUncertainty = Math.min(1, weightStd / 5); // 5kg std = max uncertainty  
  const bmiUncertainty = Math.min(1, bmiStd / 2);       // 2 BMI points = max uncertainty
  
  return (heightUncertainty + weightUncertainty + bmiUncertainty) / 3;
};

/**
 * Create empty measurement for edge cases
 */
const createEmptyMeasurement = (): AggregatedMeasurement => ({
  mean: 0,
  median: 0,
  std: 0,
  min: 0,
  max: 0,
  outliers_rejected: 0,
  confidence_interval: [0, 0]
});

/**
 * Validate aggregation quality meets acceptance criteria
 */
export const validateAggregationQuality = (result: AggregationResult): {
  isValid: boolean;
  stdReductionAchieved: boolean;
  latencyMet: boolean;
  issues: string[];
} => {
  const issues: string[] = [];
  
  // Check latency requirement (< 800ms)
  if (!result.aggregation_metadata.target_latency_met) {
    issues.push(`Latency ${result.aggregation_metadata.processing_time_ms}ms exceeds 800ms target`);
  }
  
  // Check if std reduction achieved (target: 30% reduction vs single frame)
  // Baseline single-frame std is typically ~3-5cm for height
  const baselineHeightStd = 4.0;
  const stdReductionPct = ((baselineHeightStd - result.height.std) / baselineHeightStd) * 100;
  const stdReductionAchieved = stdReductionPct >= 30;
  
  if (!stdReductionAchieved) {
    issues.push(`Height std reduction ${stdReductionPct.toFixed(1)}% below 30% target`);
  }
  
  // Check minimum valid frames
  if (result.aggregation_metadata.valid_frames < 5) {
    issues.push(`Only ${result.aggregation_metadata.valid_frames} valid frames (minimum 5 recommended)`);
  }
  
  return {
    isValid: issues.length === 0,
    stdReductionAchieved,
    latencyMet: result.aggregation_metadata.target_latency_met,
    issues
  };
};
