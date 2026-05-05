/**
 * Blending Engine
 * Blends scan results with calibration data
 */

import { loadUnifiedCalibration } from './unifiedCalibrationLoader';
import { getBaseline } from './baselineEngine';

export interface BlendingConfig {
  anchorWeight: number;
  scanWeight: number;
  populationWeight: number;
  minScansForFullWeight: number;
}

export interface BlendedResult {
  metricType: string;
  blendedValue: number;
  scanValue: number;
  anchorValue: number | null;
  populationValue: number;
  weights: {
    scan: number;
    anchor: number;
    population: number;
  };
  confidence: number;
}

const DEFAULT_CONFIG: BlendingConfig = {
  anchorWeight: 0.4,
  scanWeight: 0.5,
  populationWeight: 0.1,
  minScansForFullWeight: 10,
};

export async function blendWithCalibration(
  userId: string,
  metricType: string,
  scanValue: number,
  scanConfidence: number,
  scanCount: number,
  config: Partial<BlendingConfig> = {}
): Promise<BlendedResult> {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  
  // Get calibration data
  const calibration = await loadUnifiedCalibration(userId);
  const anchor = calibration.anchors.find(a => a.metricType === metricType);
  const baseline = await getBaseline(userId, metricType);

  // Calculate dynamic weights based on scan count
  const scanMaturity = Math.min(scanCount / cfg.minScansForFullWeight, 1);
  
  let scanWeight = cfg.scanWeight * scanMaturity * scanConfidence;
  let anchorWeight = anchor ? cfg.anchorWeight * (1 - scanMaturity * 0.5) : 0;
  let populationWeight = cfg.populationWeight * (1 - scanMaturity);

  // Normalize weights
  const totalWeight = scanWeight + anchorWeight + populationWeight;
  if (totalWeight > 0) {
    scanWeight /= totalWeight;
    anchorWeight /= totalWeight;
    populationWeight /= totalWeight;
  } else {
    scanWeight = 1;
    anchorWeight = 0;
    populationWeight = 0;
  }

  // Calculate blended value
  let blendedValue = scanValue * scanWeight;
  if (anchor) {
    blendedValue += anchor.anchorValue * anchorWeight;
  }
  blendedValue += baseline.baselineValue * populationWeight;

  // Calculate confidence
  const confidence = Math.min(
    scanConfidence * scanWeight +
    (anchor ? 0.9 * anchorWeight : 0) +
    0.5 * populationWeight,
    0.99
  );

  return {
    metricType,
    blendedValue,
    scanValue,
    anchorValue: anchor?.anchorValue || null,
    populationValue: baseline.baselineValue,
    weights: {
      scan: scanWeight,
      anchor: anchorWeight,
      population: populationWeight,
    },
    confidence,
  };
}

export async function blendAllMetrics(
  userId: string,
  scanResults: Array<{ metricType: string; value: number; confidence: number }>,
  scanCount: number
): Promise<Map<string, BlendedResult>> {
  const results = new Map<string, BlendedResult>();
  
  for (const result of scanResults) {
    const blended = await blendWithCalibration(
      userId,
      result.metricType,
      result.value,
      result.confidence,
      scanCount
    );
    results.set(result.metricType, blended);
  }

  return results;
}

// Additional exports for useCalibration hook compatibility
import { CalibrationStateEnum, CalibrationConfidenceLevel, CalibratedOutput } from './stateTypes';

// In-memory blending weights per user
const blendingWeights = new Map<string, number>();

export function getBlendingWeight(userId: string): number {
  return blendingWeights.get(userId) || 0;
}

export function updateBlendingWeight(userId: string, scanCount?: number): number {
  const count = scanCount ?? 0;
  const weight = Math.min(count / 10, 1.0);
  blendingWeights.set(userId, weight);
  return weight;
}

export function getBlendingInfo(userId: string): { weight: number; config: BlendingConfig } {
  return {
    weight: getBlendingWeight(userId),
    config: DEFAULT_CONFIG,
  };
}

export function processBlendedPrediction(
  userId: string,
  parameter: string,
  rawValue: number
): CalibratedOutput {
  const blendingWeight = getBlendingWeight(userId);
  const globalEstimate = rawValue;
  const personalizedEstimate = rawValue;
  const finalValue = globalEstimate * (1 - blendingWeight) + personalizedEstimate * blendingWeight;
  
  let calibrationState = CalibrationStateEnum.Uncalibrated;
  let confidenceLevel = CalibrationConfidenceLevel.Low;
  
  if (blendingWeight >= 0.8) {
    calibrationState = CalibrationStateEnum.Calibrated;
    confidenceLevel = CalibrationConfidenceLevel.High;
  } else if (blendingWeight >= 0.5) {
    calibrationState = CalibrationStateEnum.PersonalizationInProgress;
    confidenceLevel = CalibrationConfidenceLevel.Medium;
  } else if (blendingWeight > 0) {
    calibrationState = CalibrationStateEnum.BaselineEstablished;
  }

  return {
    parameter,
    rawValue,
    globalEstimate,
    personalizedEstimate,
    finalValue,
    blendingWeight,
    calibrationState,
    confidenceLevel,
    isPersonalized: blendingWeight > 0,
    displayLabel: blendingWeight >= 0.5 ? 'Personalized' : 'Estimated',
    displayMessage: blendingWeight >= 0.8 
      ? 'Fully personalized prediction'
      : blendingWeight >= 0.5
        ? 'Building personalization...'
        : 'Population-based estimate',
    timestamp: new Date().toISOString(),
  };
}
