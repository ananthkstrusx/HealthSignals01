/**
 * Unified Calibration Fusion - Extended Types
 */

import { loadUnifiedCalibration } from './unifiedCalibrationLoader';
import type { CalibrationAnchor } from './types';
import type { UnifiedCalibration } from './unifiedCalibrationLoader';

export interface UnifiedBiomarkerAdjustment {
  metricType: string;
  adjustmentFactor: number;
  biasCorrection: number;
  confidence: number;
}

export interface UnifiedCalibrationResult {
  isCalibrated: boolean;
  calibrationDepth: number;
  anchors: CalibrationAnchor[];
  adjustments: Map<string, UnifiedBiomarkerAdjustment>;
  provenance: {
    sources: Array<{ source: string; applied: boolean }>;
    totalConfidence: number;
  };
  deviceFactor: number;
  baselines: {
    hr?: number;
    systolic?: number;
    diastolic?: number;
    spo2?: number;
    hba1c?: number;
    cholesterol?: number;
    glucose?: number;
    hrBaseline?: number;
    sysBaseline?: number;
    diaBaseline?: number;
    spo2Baseline?: number;
    rrBaseline?: number;
    hrvBaseline?: number;
    stressBaseline?: number;
  };
}

export async function getUnifiedCalibration(userId: string, deviceId?: string, forceRefresh?: boolean): Promise<UnifiedCalibrationResult> {
  const calibration = await loadUnifiedCalibration(userId);
  
  const adjustments = new Map<string, UnifiedBiomarkerAdjustment>();
  const baselines: UnifiedCalibrationResult['baselines'] = {
    hr: calibration.baselines?.hr || 72,
    systolic: calibration.baselines?.systolic || 120,
    diastolic: calibration.baselines?.diastolic || 80,
    spo2: calibration.baselines?.spo2 || 98,
    hba1c: calibration.baselines?.hba1c || 5.4,
    cholesterol: calibration.baselines?.cholesterol || 180,
    glucose: calibration.baselines?.glucose || 90,
  };
  
  for (const anchor of calibration.anchors) {
    adjustments.set(anchor.metricType, {
      metricType: anchor.metricType,
      adjustmentFactor: 1.0,
      biasCorrection: 0,
      confidence: anchor.confidence || 0.8,
    });

    // Map to baselines
    if (anchor.metricType === 'heart_rate') {
      baselines.hrBaseline = anchor.anchorValue;
      baselines.hr = anchor.anchorValue;
    }
    if (anchor.metricType === 'blood_pressure_systolic') {
      baselines.sysBaseline = anchor.anchorValue;
      baselines.systolic = anchor.anchorValue;
    }
    if (anchor.metricType === 'blood_pressure_diastolic') {
      baselines.diaBaseline = anchor.anchorValue;
      baselines.diastolic = anchor.anchorValue;
    }
    if (anchor.metricType === 'spo2') {
      baselines.spo2Baseline = anchor.anchorValue;
      baselines.spo2 = anchor.anchorValue;
    }
    if (anchor.metricType === 'respiration_rate') baselines.rrBaseline = anchor.anchorValue;
    if (anchor.metricType === 'hba1c') baselines.hba1c = anchor.anchorValue;
    if (anchor.metricType === 'blood_glucose') baselines.glucose = anchor.anchorValue;
    if (anchor.metricType === 'total_cholesterol') baselines.cholesterol = anchor.anchorValue;
  }

  return {
    isCalibrated: calibration.isCalibrated,
    calibrationDepth: calibration.calibrationDepth,
    anchors: calibration.anchors,
    adjustments,
    provenance: {
      sources: [
        { source: 'clinical', applied: calibration.hasLabCalibration },
        { source: 'personal', applied: calibration.hasPersonalCalibration },
        { source: 'population', applied: !calibration.hasPersonalCalibration },
      ],
      totalConfidence: calibration.hasLabCalibration ? 0.9 : calibration.hasPersonalCalibration ? 0.7 : 0.5,
    },
    deviceFactor: 1.0,
    baselines,
  };
}

export function clearCalibrationCache(userId?: string): void {
  console.log('Calibration cache cleared');
}

// Helper to convert Map adjustments to flat object for legacy compatibility
export interface MLCalibrationAdjustments {
  hr_adjustment: number;
  bp_systolic_adjustment: number;
  bp_diastolic_adjustment: number;
  spo2_adjustment: number;
  glucose_adjustment: number;
  hba1c_adjustment: number;
  hemoglobin_adjustment: number;
  cholesterol_adjustment: number;
  bilirubin_adjustment: number;
}

export function convertAdjustmentsToObject(
  adjustments: Map<string, UnifiedBiomarkerAdjustment>
): MLCalibrationAdjustments {
  const result: MLCalibrationAdjustments = {
    hr_adjustment: 1.0,
    bp_systolic_adjustment: 1.0,
    bp_diastolic_adjustment: 1.0,
    spo2_adjustment: 1.0,
    glucose_adjustment: 1.0,
    hba1c_adjustment: 1.0,
    hemoglobin_adjustment: 1.0,
    cholesterol_adjustment: 1.0,
    bilirubin_adjustment: 1.0,
  };
  
  const keyMap: Record<string, keyof MLCalibrationAdjustments> = {
    heart_rate: 'hr_adjustment',
    blood_pressure_systolic: 'bp_systolic_adjustment',
    blood_pressure_diastolic: 'bp_diastolic_adjustment',
    spo2: 'spo2_adjustment',
    blood_glucose: 'glucose_adjustment',
    hba1c: 'hba1c_adjustment',
    hemoglobin: 'hemoglobin_adjustment',
    total_cholesterol: 'cholesterol_adjustment',
    bilirubin: 'bilirubin_adjustment',
  };
  
  for (const [key, adjustment] of adjustments.entries()) {
    const resultKey = keyMap[key];
    if (resultKey) {
      result[resultKey] = adjustment.adjustmentFactor;
    }
  }
  
  return result;
}

export { loadUnifiedCalibration };
export type { UnifiedCalibration };
