/**
 * Quality Gating Service
 * Gates calibration and output quality
 */

import { ScanQualityAssessment } from './stateTypes';

export interface QualityGate {
  passed: boolean;
  score: number;
  reason?: string;
}

export interface QualityMetrics {
  signalQuality: number;
  temporalStability: number;
  roiStability: number;
  calibrationDepth: number;
}

export const QUALITY_THRESHOLDS = {
  MIN_SQI_FOR_OUTPUT: 0.3,
  MIN_SQI_FOR_NUMERIC: 0.6,
  MIN_SQI_FOR_TREND: 0.5,
  MIN_TEMPORAL_STABILITY: 0.7,
  MIN_ROI_STABILITY: 0.6,
  MIN_CALIBRATION_DEPTH: 0.3,
} as const;

export function gateSignalQuality(sqi: number): QualityGate {
  if (sqi >= QUALITY_THRESHOLDS.MIN_SQI_FOR_NUMERIC) {
    return { passed: true, score: sqi, reason: 'High quality signal' };
  }
  if (sqi >= QUALITY_THRESHOLDS.MIN_SQI_FOR_OUTPUT) {
    return { passed: true, score: sqi, reason: 'Acceptable signal for risk bands' };
  }
  return { passed: false, score: sqi, reason: 'Signal quality too low' };
}

export function gateTemporalStability(stability: number): QualityGate {
  if (stability >= QUALITY_THRESHOLDS.MIN_TEMPORAL_STABILITY) {
    return { passed: true, score: stability };
  }
  return { passed: false, score: stability, reason: 'Temporal stability insufficient' };
}

export function gateRoiStability(stability: number): QualityGate {
  if (stability >= QUALITY_THRESHOLDS.MIN_ROI_STABILITY) {
    return { passed: true, score: stability };
  }
  return { passed: false, score: stability, reason: 'ROI stability insufficient' };
}

export function gateCalibrationDepth(depth: number): QualityGate {
  if (depth >= QUALITY_THRESHOLDS.MIN_CALIBRATION_DEPTH) {
    return { passed: true, score: depth };
  }
  return { passed: false, score: depth, reason: 'Insufficient calibration data' };
}

export function gateAllQuality(metrics: QualityMetrics): {
  overallPassed: boolean;
  gates: Record<string, QualityGate>;
  displayLevel: 'hidden' | 'trend_only' | 'numeric';
} {
  const gates = {
    signalQuality: gateSignalQuality(metrics.signalQuality),
    temporalStability: gateTemporalStability(metrics.temporalStability),
    roiStability: gateRoiStability(metrics.roiStability),
    calibrationDepth: gateCalibrationDepth(metrics.calibrationDepth),
  };

  const overallPassed = Object.values(gates).every(g => g.passed);

  // Determine display level
  let displayLevel: 'hidden' | 'trend_only' | 'numeric' = 'hidden';
  if (metrics.signalQuality >= QUALITY_THRESHOLDS.MIN_SQI_FOR_NUMERIC && overallPassed) {
    displayLevel = 'numeric';
  } else if (metrics.signalQuality >= QUALITY_THRESHOLDS.MIN_SQI_FOR_OUTPUT) {
    displayLevel = 'trend_only';
  }

  return { overallPassed, gates, displayLevel };
}

export function determineDisplayEligibility(
  sqi: number,
  calibrationDepth: number
): 'hidden' | 'trend_only' | 'numeric_trend' {
  if (sqi < QUALITY_THRESHOLDS.MIN_SQI_FOR_OUTPUT) {
    return 'hidden';
  }
  if (sqi >= QUALITY_THRESHOLDS.MIN_SQI_FOR_NUMERIC && calibrationDepth >= 0.5) {
    return 'numeric_trend';
  }
  return 'trend_only';
}

// Quality assessment function for hooks
export function assessScanQuality(scanId: string, metrics: QualityMetrics): ScanQualityAssessment {
  const gates = gateAllQuality(metrics);
  const rejectionReasons: string[] = [];
  
  Object.entries(gates.gates).forEach(([key, gate]) => {
    if (!gate.passed && gate.reason) {
      rejectionReasons.push(gate.reason);
    }
  });

  return {
    scanId,
    eligible: gates.overallPassed,
    signalQuality: metrics.signalQuality,
    temporalStability: metrics.temporalStability,
    roiStability: metrics.roiStability,
    rejectionReasons,
    timestamp: new Date().toISOString(),
  };
}

// Compute quality metrics from context
export function computeQualityFromContext(context: { lqi: number; vpq: number }): QualityMetrics {
  return {
    signalQuality: context.vpq,
    temporalStability: context.vpq * 0.9,
    roiStability: context.lqi * 0.85,
    calibrationDepth: 0.5, // Default, will be updated from profile
  };
}
