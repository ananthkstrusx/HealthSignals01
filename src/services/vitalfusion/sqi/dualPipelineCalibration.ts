/**
 * Dual-Pipeline Calibration System
 * Applies A×Pred + B correction separately for rPPG and Facial channels before fusion
 */

import { VFSQIResult } from './vfSqiEngine';

export interface CalibrationCoefficients {
  biomarker: string;
  rppg: { A: number; B: number };
  facial: { A: number; B: number };
}

export interface BiomarkerPredictions {
  biomarker: string;
  rppg_raw: number;
  facial_raw: number;
}

export interface CalibratedResult {
  biomarker: string;
  rppg_corrected: number;
  facial_corrected: number;
  fused_value: number;
  weights: { rppg: number; facial: number };
}

// Default calibration coefficients (to be updated with real training data)
const DEFAULT_COEFFICIENTS: Record<string, CalibrationCoefficients> = {
  hba1c: {
    biomarker: 'hba1c',
    rppg: { A: 1.05, B: -0.2 },
    facial: { A: 0.98, B: 0.15 },
  },
  glucose: {
    biomarker: 'glucose',
    rppg: { A: 1.08, B: -5.0 },
    facial: { A: 0.95, B: 8.0 },
  },
  cholesterol: {
    biomarker: 'cholesterol',
    rppg: { A: 1.02, B: -3.0 },
    facial: { A: 1.01, B: 2.0 },
  },
  hemoglobin: {
    biomarker: 'hemoglobin',
    rppg: { A: 1.03, B: -0.5 },
    facial: { A: 0.99, B: 0.3 },
  },
  creatinine: {
    biomarker: 'creatinine',
    rppg: { A: 1.00, B: 0.0 },
    facial: { A: 1.00, B: 0.0 },
  },
};

/**
 * Apply dual-pipeline calibration and fusion
 */
export const calibrateAndFuse = (
  predictions: BiomarkerPredictions,
  vfsqi: VFSQIResult,
  coefficients?: CalibrationCoefficients
): CalibratedResult => {
  // Get calibration coefficients
  const coeff = coefficients || DEFAULT_COEFFICIENTS[predictions.biomarker.toLowerCase()] || {
    biomarker: predictions.biomarker,
    rppg: { A: 1.0, B: 0.0 },
    facial: { A: 1.0, B: 0.0 },
  };

  // Apply calibration: Corrected = (Pred * A) + B
  const rppg_corrected = (predictions.rppg_raw * coeff.rppg.A) + coeff.rppg.B;
  const facial_corrected = (predictions.facial_raw * coeff.facial.A) + coeff.facial.B;

  // Calculate fusion weights from SQI components
  const totalSQI = vfsqi.rppg.snr + vfsqi.facial.illumination;
  const weights = {
    rppg: totalSQI > 0 ? vfsqi.rppg.snr / totalSQI : 0.45,
    facial: totalSQI > 0 ? vfsqi.facial.illumination / totalSQI : 0.55,
  };

  // Fusion: weighted average
  const fused_value = (weights.rppg * rppg_corrected) + (weights.facial * facial_corrected);

  // Apply range clamping
  const clamped_value = clampBiomarker(predictions.biomarker, fused_value);

  return {
    biomarker: predictions.biomarker,
    rppg_corrected,
    facial_corrected,
    fused_value: clamped_value,
    weights,
  };
};

/**
 * Clamp biomarker values to physiological ranges
 */
const clampBiomarker = (biomarker: string, value: number): number => {
  const ranges: Record<string, { min: number; max: number }> = {
    hba1c: { min: 3.5, max: 14.0 },
    glucose: { min: 50, max: 300 },
    cholesterol: { min: 90, max: 350 },
    hemoglobin: { min: 7.0, max: 20.0 },
    creatinine: { min: 0.5, max: 5.0 },
  };

  const range = ranges[biomarker.toLowerCase()];
  if (!range) return value;

  return Math.max(range.min, Math.min(range.max, value));
};

/**
 * Update calibration coefficients (for super user control)
 */
export const updateCalibrationCoefficients = (
  biomarker: string,
  channel: 'rppg' | 'facial',
  A: number,
  B: number
): void => {
  const key = biomarker.toLowerCase();
  if (!DEFAULT_COEFFICIENTS[key]) {
    DEFAULT_COEFFICIENTS[key] = {
      biomarker,
      rppg: { A: 1.0, B: 0.0 },
      facial: { A: 1.0, B: 0.0 },
    };
  }
  DEFAULT_COEFFICIENTS[key][channel] = { A, B };
};

/**
 * Get all calibration coefficients
 */
export const getAllCalibrationCoefficients = (): CalibrationCoefficients[] => {
  return Object.values(DEFAULT_COEFFICIENTS);
};
