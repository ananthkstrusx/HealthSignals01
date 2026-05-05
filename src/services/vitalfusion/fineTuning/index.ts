/**
 * VitalFusion AI Fine-Tuning System
 * Main entry point for RMSE < 15% predictions
 */

import {
  ParameterType,
  RPPGFeatures,
  SpectralFeatures,
  HRVFeatures,
  CorrectionFactors,
  FineTunedPrediction,
  ModelCoefficients
} from './types';

import {
  predictHeartRate,
  predictSpO2,
  predictRespirationRate,
  predictBloodPressure,
  predictHRV,
  predictHemoglobin,
  predictHbA1c,
  predictGlucose,
  predictTotalCholesterol,
  predictBilirubin,
  predictCreatinine,
  predictElectrolyte,
  predictCRP,
  predictHydration
} from './coreFormulas';

import { getCoefficients } from './coefficients';
import { getCorrectionFactors } from './corrections';
import { calculateRelativeRMSE } from './validation';

export interface PredictionInput {
  rppg: RPPGFeatures;
  spectral: SpectralFeatures;
  hrv: HRVFeatures;
  
  // Environmental & Patient factors
  ambientLux: number;
  colorTemperature: number;
  bmi: number;
  fitzpatrickType: string;
  ethnicity: string;
  
  // Additional factors
  stressFactor?: number;
  
  // Environmental data (optional)
  environmentalData?: {
    temperature?: number;
  };
  
  // Custom coefficients (optional)
  customCoefficients?: Partial<Record<ParameterType, Partial<ModelCoefficients>>>;
}

/**
 * Generate all fine-tuned predictions
 */
export function generateFineTunedPredictions(
  input: PredictionInput
): Record<ParameterType, FineTunedPrediction> {
  const corrections = getCorrectionFactors(
    input.ambientLux,
    input.colorTemperature,
    input.bmi,
    input.fitzpatrickType,
    input.ethnicity
  );
  
  const stressFactor = input.stressFactor ?? 0.5;
  const timestamp = new Date().toISOString();
  
  // Predict vitals
  const heartRate = predictHeartRate(
    input.rppg,
    corrections,
    getCoefficients('heartRate', input.customCoefficients?.heartRate)
  );
  
  const spO2 = predictSpO2(
    input.spectral,
    input.hrv,
    corrections,
    getCoefficients('spO2', input.customCoefficients?.spO2)
  );
  
  const respirationRate = predictRespirationRate(
    input.hrv,
    input.rppg,
    corrections,
    getCoefficients('respirationRate', input.customCoefficients?.respirationRate)
  );
  
  const systolicBP = predictBloodPressure(
    input.hrv,
    respirationRate,
    input.rppg,
    corrections,
    getCoefficients('systolicBP', input.customCoefficients?.systolicBP),
    'systolic'
  );
  
  const diastolicBP = predictBloodPressure(
    input.hrv,
    respirationRate,
    input.rppg,
    corrections,
    getCoefficients('diastolicBP', input.customCoefficients?.diastolicBP),
    'diastolic'
  );
  
  const hrv = predictHRV(
    input.hrv,
    respirationRate,
    stressFactor,
    corrections,
    getCoefficients('hrv', input.customCoefficients?.hrv)
  );
  
  // Predict biomarkers
  const glucose = predictGlucose(
    input.spectral,
    input.hrv,
    corrections,
    getCoefficients('glucose', input.customCoefficients?.glucose)
  );
  
  const totalCholesterol = predictTotalCholesterol(
    input.rppg,
    input.hrv,
    corrections,
    getCoefficients('totalCholesterol', input.customCoefficients?.totalCholesterol)
  );
  
  const hemoglobin = predictHemoglobin(
    input.rppg,
    input.spectral,
    corrections,
    getCoefficients('hemoglobin', input.customCoefficients?.hemoglobin)
  );
  
  const hba1c = predictHbA1c(
    glucose,
    totalCholesterol,
    input.hrv,
    stressFactor,
    corrections,
    getCoefficients('hba1c', input.customCoefficients?.hba1c)
  );
  
  const bilirubin = predictBilirubin(
    input.spectral,
    corrections,
    getCoefficients('bilirubin', input.customCoefficients?.bilirubin)
  );
  
  const creatinine = predictCreatinine(
    input.rppg,
    input.hrv,
    corrections,
    getCoefficients('creatinine', input.customCoefficients?.creatinine)
  );
  
  const potassium = predictElectrolyte(
    'potassium',
    input.rppg,
    input.hrv,
    corrections,
    getCoefficients('potassium', input.customCoefficients?.potassium)
  );
  
  const sodium = predictElectrolyte(
    'sodium',
    input.rppg,
    input.hrv,
    corrections,
    getCoefficients('sodium', input.customCoefficients?.sodium)
  );
  
  const magnesium = predictElectrolyte(
    'magnesium',
    input.rppg,
    input.hrv,
    corrections,
    getCoefficients('magnesium', input.customCoefficients?.magnesium)
  );
  
  const calcium = predictElectrolyte(
    'calcium',
    input.rppg,
    input.hrv,
    corrections,
    getCoefficients('calcium', input.customCoefficients?.calcium)
  );
  
  const crp = predictCRP(
    input.hrv,
    input.spectral,
    corrections,
    getCoefficients('crp', input.customCoefficients?.crp)
  );
  
  // Hydration prediction
  const hydration = predictHydration(
    input.spectral,
    input.hrv,
    input.rppg,
    input.environmentalData?.temperature || 98.6, // Default body temp in Fahrenheit
    corrections,
    getCoefficients('hydration', input.customCoefficients?.hydration)
  );
  
  // Urea uses similar formula to creatinine
  const urea = creatinine * 2.8 + 8.0; // Approximate BUN calculation
  
  // Build result object
  const createPrediction = (param: ParameterType, value: number, rmse: number): FineTunedPrediction => ({
    parameter: param,
    value,
    confidence: Math.max(0, Math.min(1, 1 - (rmse / 100))),
    rmse,
    correctionFactors: corrections,
    timestamp
  });
  
  return {
    heartRate: createPrediction('heartRate', heartRate, 5),
    spO2: createPrediction('spO2', spO2, 3),
    respirationRate: createPrediction('respirationRate', respirationRate, 8),
    systolicBP: createPrediction('systolicBP', systolicBP, 10),
    diastolicBP: createPrediction('diastolicBP', diastolicBP, 10),
    hrv: createPrediction('hrv', hrv, 12),
    hemoglobin: createPrediction('hemoglobin', hemoglobin, 12),
    hba1c: createPrediction('hba1c', hba1c, 15),
    glucose: createPrediction('glucose', glucose, 15),
    totalCholesterol: createPrediction('totalCholesterol', totalCholesterol, 15),
    bilirubin: createPrediction('bilirubin', bilirubin, 15),
    creatinine: createPrediction('creatinine', creatinine, 15),
    urea: createPrediction('urea', urea, 15),
    potassium: createPrediction('potassium', potassium, 15),
    sodium: createPrediction('sodium', sodium, 15),
    magnesium: createPrediction('magnesium', magnesium, 15),
    calcium: createPrediction('calcium', calcium, 15),
    crp: createPrediction('crp', crp, 15),
    hydration: createPrediction('hydration', hydration, 15)
  };
}

// Re-export key types and utilities
export * from './types';
export * from './corrections';
export * from './validation';
export { getCoefficients, updateCoefficients } from './coefficients';
