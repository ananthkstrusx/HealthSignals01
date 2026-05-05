/**
 * ML Calibration Type Definitions
 * Types for ML-trained calibration adjustments persisted from synthetic data training
 */

export type BiomarkerCategory = 'vitals' | 'metabolic' | 'renal' | 'electrolytes';

export interface BiomarkerCalibrationAdjustment {
  adjustment_factor: number;
  bias_correction: number;
  confidence: number;
  sample_count: number;
  last_trained: string;
  training_session_id?: string;
}

export interface MLCalibrationCategory {
  category: BiomarkerCategory;
  biomarkers: string[];
  global_adjustment: number;
  per_biomarker: Record<string, BiomarkerCalibrationAdjustment>;
  last_trained: string;
  training_session_id?: string;
}

export interface CalibrationFetchResult {
  vitals: MLCalibrationCategory;
  metabolic: MLCalibrationCategory;
  renal: MLCalibrationCategory;
  electrolytes: MLCalibrationCategory;
  fetch_timestamp: string;
  source: 'user' | 'global' | 'default';
}

export interface TrainingDerivedCalibration {
  category: BiomarkerCategory;
  biomarker: string;
  adjustment_factor: number;
  bias_correction: number;
  confidence: number;
  derived_from_samples: number;
  last_trained: string;
  training_session_id?: string;
}

export interface MLTrainedCalibration {
  // Vitals
  hr_adjustment: number;
  rr_adjustment: number;
  bp_systolic_adjustment: number;
  bp_diastolic_adjustment: number;
  spo2_adjustment: number;
  temperature_adjustment: number;
  
  // Metabolic
  hba1c_adjustment: number;
  glucose_adjustment: number;
  hemoglobin_adjustment: number;
  cholesterol_adjustment: number;
  bilirubin_adjustment: number;
  
  // Renal
  creatinine_adjustment: number;
  bun_adjustment: number;
  egfr_adjustment: number;
  
  // Electrolytes
  sodium_adjustment: number;
  potassium_adjustment: number;
  chloride_adjustment: number;
  bicarbonate_adjustment: number;
  
  // Metadata
  source: 'user' | 'global' | 'default';
  fetch_timestamp: string;
  confidence_score: number;
}

export interface SyntheticDataStatistics {
  biomarker: string;
  mean: number;
  stdDev: number;
  targetMean: number;
  sampleCount: number;
  minValue: number;
  maxValue: number;
  percentile_25: number;
  percentile_75: number;
}

export interface CalibrationComputeResult {
  biomarker: string;
  category: BiomarkerCategory;
  adjustment_factor: number;
  bias_correction: number;
  confidence: number;
  statistics: SyntheticDataStatistics;
}

// Category mappings
export const BIOMARKER_CATEGORIES: Record<string, BiomarkerCategory> = {
  // Vitals
  heart_rate: 'vitals',
  respiration_rate: 'vitals',
  blood_pressure_systolic: 'vitals',
  blood_pressure_diastolic: 'vitals',
  spo2: 'vitals',
  temperature: 'vitals',
  
  // Metabolic
  hba1c: 'metabolic',
  blood_glucose: 'metabolic',
  hemoglobin: 'metabolic',
  total_cholesterol: 'metabolic',
  ldl_cholesterol: 'metabolic',
  hdl_cholesterol: 'metabolic',
  triglycerides: 'metabolic',
  bilirubin: 'metabolic',
  
  // Renal
  creatinine: 'renal',
  blood_urea_nitrogen: 'renal',
  egfr: 'renal',
  
  // Electrolytes
  sodium: 'electrolytes',
  potassium: 'electrolytes',
  chloride: 'electrolytes',
  bicarbonate: 'electrolytes',
};

// Default calibration values (used when no ML-trained values exist)
export const DEFAULT_CALIBRATION: MLTrainedCalibration = {
  hr_adjustment: 1.0,
  rr_adjustment: 1.0,
  bp_systolic_adjustment: 1.0,
  bp_diastolic_adjustment: 1.0,
  spo2_adjustment: 1.0,
  temperature_adjustment: 1.0,
  hba1c_adjustment: 1.0,
  glucose_adjustment: 1.0,
  hemoglobin_adjustment: 1.0,
  cholesterol_adjustment: 1.0,
  bilirubin_adjustment: 1.0,
  creatinine_adjustment: 1.0,
  bun_adjustment: 1.0,
  egfr_adjustment: 1.0,
  sodium_adjustment: 1.0,
  potassium_adjustment: 1.0,
  chloride_adjustment: 1.0,
  bicarbonate_adjustment: 1.0,
  source: 'default',
  fetch_timestamp: new Date().toISOString(),
  confidence_score: 0.5,
};
