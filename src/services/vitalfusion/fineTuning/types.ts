/**
 * Forecura Vytalynx Fine-Tuning Types
 * RMSE < 15% Target Specification v2
 */

export type VitalType = 
  | 'heartRate' 
  | 'spO2' 
  | 'respirationRate' 
  | 'systolicBP' 
  | 'diastolicBP' 
  | 'hrv';

export type BiomarkerType = 
  | 'hemoglobin' 
  | 'hba1c' 
  | 'glucose' 
  | 'totalCholesterol' 
  | 'bilirubin' 
  | 'creatinine' 
  | 'urea' 
  | 'potassium' 
  | 'sodium' 
  | 'magnesium' 
  | 'calcium' 
  | 'crp'
  | 'hydration';

export type ParameterType = VitalType | BiomarkerType;

export interface RPPGFeatures {
  peakPeriodicity: number;
  variance: number;
  amplitude: number;
  slope: number;
  baselineDrift: number;
  frequencyShift: number;
}

export interface SpectralFeatures {
  redGreenRatio: number;
  greenYellowRatio: number;
  blueRedRatio: number;
  yellowIndex: number;
  flushIndex: number;
}

export interface HRVFeatures {
  sdnn: number;
  lfHfRatio: number;
  lf: number;
  hf: number;
  ibiVariance: number;
}

export interface CorrectionFactors {
  deltaLighting: number;    // Deviation from neutral 400 lux, 5000K
  bmi: number;              // BMI value
  fitzpatrickIndex: number; // 1-6 scale
  ethnicityBias: number;    // Learned embedding/correction
}

export interface ModelCoefficients {
  alpha: number;            // Intercept
  beta: number[];           // Feature weights
  gamma: number[];          // Correction weights [lighting, BMI, Fitzpatrick, Ethnicity]
}

export interface ValidationMetrics {
  rmse: number;             // Relative RMSE (target < 15%)
  mae: number;
  r2: number;
  confidenceInterval95: [number, number];
  fairnessDelta: number;    // Max delta across demographic groups (target ≤ 5%)
}

export interface FineTunedPrediction {
  parameter: ParameterType;
  value: number;
  confidence: number;
  rmse: number;
  correctionFactors: CorrectionFactors;
  timestamp: string;
}

export interface FairnessMetrics {
  fitzpatrickGroups: Record<string, number>; // RMSE per Fitzpatrick type
  bmiGroups: Record<string, number>;         // RMSE per BMI range
  ethnicityGroups: Record<string, number>;   // RMSE per ethnicity
  maxDelta: number;                          // Max difference (target ≤ 5%)
}

export interface AdaptiveCalibration {
  parameterId: string;
  coefficients: ModelCoefficients;
  lastUpdated: string;
  validationMetrics: ValidationMetrics;
  sampleSize: number;
}

export interface FineTuningConfig {
  enableAdaptiveRecalibration: boolean;
  recalibrationFrequency: 'daily' | 'weekly' | 'monthly';
  rmseThreshold: number;      // Default 15%
  fairnessThreshold: number;  // Default 5%
  alertThreshold: number;     // Default 12%
  rollbackThreshold: number;  // Default 15%
}
