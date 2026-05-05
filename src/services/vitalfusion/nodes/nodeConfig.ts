/**
 * VitalFusion Node Configuration
 * Tunable parameters for the 13-node pipeline
 */

import { ConfidenceWeights } from './NodeEngine';

// Default confidence weights (tunable from validation data)
export const defaultConfidenceWeights: ConfidenceWeights = {
  w1: 0.35, // SQI weight
  w2: 0.25, // Temporal stability weight
  w3: 0.25, // Physiological consistency weight
  w4: 0.15, // Cross-ROI agreement weight
};

// Node-specific confidence thresholds (LOWERED for better data visibility)
export const nodeConfidenceThresholds = {
  rppgCore: 0.25,
  bloodPressure: 0.3,
  facialBiomarker: 0.25,
  metabolicProxy: 0.3,
  cognitive: 0.25,
  circadian: 0.35,
  temperature: 0.3,
  electrolyteRenal: 0.25,  // Lowered from 0.5 to show electrolyte data
  inflammation: 0.25,      // Lowered from 0.4 to show inflammation markers
};

// Circadian dampening default factors
export const defaultCircadianDampening = {
  stress: 1.0,
  cognitive: 1.0,
  cardiometabolic: 1.0,
};

// Hydration gate threshold (LOWERED for better data flow)
export const hydrationGateThreshold = 0.3;

// UI value ranges (for clamping to existing UI)
export const uiValueRanges = {
  heartRate: { min: 40, max: 200, decimals: 0 },
  hrv: { min: 5, max: 200, decimals: 1 },
  respiratoryRate: { min: 8, max: 30, decimals: 0 },
  spo2: { min: 94, max: 100, decimals: 0 },
  sbp: { min: 70, max: 200, decimals: 0 },
  dbp: { min: 40, max: 130, decimals: 0 },
  hemoglobin: { min: 8, max: 20, decimals: 1 },
  hba1c: { min: 4, max: 14, decimals: 1 },
  glucose: { min: 50, max: 400, decimals: 0 },
  cholesterol: { min: 100, max: 350, decimals: 0 },
  bilirubin: { min: 0.1, max: 3.0, decimals: 1 },
  creatinine: { min: 0.5, max: 4.0, decimals: 2 },
  sodium: { min: 125, max: 155, decimals: 0 },
  potassium: { min: 2.5, max: 6.5, decimals: 1 },
  temperature: { min: 35, max: 42, decimals: 1 },
  crp: { min: 0, max: 100, decimals: 1 },
  // Composite scores
  cardiometabolicScore: { min: 0, max: 100, decimals: 0 },
  stressRecoveryScore: { min: 0, max: 100, decimals: 0 },
  vascularAge: { min: 18, max: 100, decimals: 0 },
  cognitiveHealthScore: { min: 0, max: 100, decimals: 0 },
  electrolyteBalance: { min: 0, max: 100, decimals: 0 },
};

// Reference ranges for physiological consistency checks
export const physiologicalReferenceRanges = {
  hrHrvRatio: { min: 0.3, max: 1.5 },
  hrRrRatio: { min: 3, max: 8 },
  sbpHrRatio: { min: 1.2, max: 3.0 },
  perfusionIndex: { min: 0.2, max: 2.0 },
};

// EWMA alpha for trend-based proxies
export const ewmaConfig = {
  hba1c: { alpha: 0.1 },
  glucoseTrend: { alpha: 0.3 },
  circadianPhase: { alpha: 0.05 },
};

// ROI configuration
export const roiConfig = {
  forehead: { weight: 0.35, minArea: 1000 },
  cheeks: { weight: 0.40, minArea: 1500 },
  periorbital: { weight: 0.25, minArea: 500 },
};

// Video capture requirements
export const captureRequirements = {
  minDuration: 45,
  maxDuration: 60,
  minFps: 30,
  preferredFps: 30,
  minResolution: { width: 640, height: 480 },
};

// Risk band thresholds for electrolytes
export const electrolyteBands = {
  sodium: { low: 135, normal: [136, 145], high: 146 },
  potassium: { low: 3.5, normal: [3.5, 5.0], high: 5.1 },
  chloride: { low: 96, normal: [97, 106], high: 107 },
  calcium: { low: 8.5, normal: [8.5, 10.5], high: 10.6 },
  magnesium: { low: 1.7, normal: [1.7, 2.2], high: 2.3 },
};

// Renal risk band thresholds
export const renalBands = {
  creatinine: { normal: 1.2, elevated: 1.5 },
  urea: { normal: 20, elevated: 25 },
};
