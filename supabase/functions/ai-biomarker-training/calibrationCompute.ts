/**
 * Calibration Compute Module for Edge Function
 * Computes ML calibration adjustments from training data statistics
 */

interface ReferenceValue {
  mean: number;
  tolerance: number;
}

interface DataStatistics {
  biomarker: string;
  category: string;
  mean: number;
  stdDev: number;
  sampleCount: number;
  minValue: number;
  maxValue: number;
}

interface CalibrationResult {
  biomarker: string;
  category: string;
  adjustment_factor: number;
  bias_correction: number;
  confidence: number;
  sample_count: number;
}

// Clinical reference values for calibration targets
const REFERENCE_VALUES: Record<string, ReferenceValue> = {
  // Vitals
  heart_rate: { mean: 72, tolerance: 15 },
  respiration_rate: { mean: 16, tolerance: 4 },
  blood_pressure_systolic: { mean: 120, tolerance: 20 },
  blood_pressure_diastolic: { mean: 80, tolerance: 12 },
  spo2: { mean: 97, tolerance: 2 },
  temperature: { mean: 98.6, tolerance: 1.0 },
  
  // Metabolic
  hba1c: { mean: 5.5, tolerance: 0.8 },
  blood_glucose: { mean: 95, tolerance: 20 },
  hemoglobin: { mean: 13.5, tolerance: 2.0 },
  total_cholesterol: { mean: 200, tolerance: 40 },
  ldl_cholesterol: { mean: 100, tolerance: 30 },
  hdl_cholesterol: { mean: 50, tolerance: 15 },
  triglycerides: { mean: 150, tolerance: 50 },
  bilirubin: { mean: 0.8, tolerance: 0.4 },
  
  // Renal
  creatinine: { mean: 1.0, tolerance: 0.3 },
  blood_urea_nitrogen: { mean: 15, tolerance: 7 },
  
  // Electrolytes
  sodium: { mean: 140, tolerance: 5 },
  potassium: { mean: 4.2, tolerance: 0.5 },
  chloride: { mean: 102, tolerance: 5 },
  bicarbonate: { mean: 24, tolerance: 3 },
};

// Biomarker to category mapping
const CATEGORY_MAP: Record<string, string> = {
  heart_rate: 'vitals',
  respiration_rate: 'vitals',
  blood_pressure_systolic: 'vitals',
  blood_pressure_diastolic: 'vitals',
  spo2: 'vitals',
  temperature: 'vitals',
  hba1c: 'metabolic',
  blood_glucose: 'metabolic',
  hemoglobin: 'metabolic',
  total_cholesterol: 'metabolic',
  ldl_cholesterol: 'metabolic',
  hdl_cholesterol: 'metabolic',
  triglycerides: 'metabolic',
  bilirubin: 'metabolic',
  creatinine: 'renal',
  blood_urea_nitrogen: 'renal',
  sodium: 'electrolytes',
  potassium: 'electrolytes',
  chloride: 'electrolytes',
  bicarbonate: 'electrolytes',
};

/**
 * Compute statistics from a dataset for a specific biomarker field
 */
export function computeStatistics(
  data: any[],
  biomarker: string,
  fieldPath: string
): DataStatistics | null {
  const values: number[] = [];
  
  for (const record of data) {
    let value = record;
    for (const key of fieldPath.split('.')) {
      value = value?.[key];
    }
    
    if (typeof value === 'number' && !isNaN(value)) {
      values.push(value);
    }
  }
  
  if (values.length === 0) {
    return null;
  }
  
  const sorted = [...values].sort((a, b) => a - b);
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  const stdDev = Math.sqrt(variance);
  
  return {
    biomarker,
    category: CATEGORY_MAP[biomarker] || 'metabolic',
    mean,
    stdDev,
    sampleCount: values.length,
    minValue: sorted[0],
    maxValue: sorted[sorted.length - 1],
  };
}

/**
 * Compute calibration adjustment from statistics
 */
export function computeCalibration(stats: DataStatistics): CalibrationResult {
  const reference = REFERENCE_VALUES[stats.biomarker] || { mean: stats.mean, tolerance: stats.stdDev };
  
  // Compute bias correction (difference between observed mean and target)
  const bias_correction = reference.mean - stats.mean;
  
  // Compute adjustment factor (ratio to scale values toward target)
  const adjustment_factor = stats.mean !== 0 
    ? reference.mean / stats.mean 
    : 1.0;
  
  // Clamp adjustment factor to reasonable bounds (±20%)
  const clamped_adjustment = Math.max(0.8, Math.min(1.2, adjustment_factor));
  
  // Compute confidence based on sample count and statistical spread
  const sampleConfidence = Math.min(1.0, stats.sampleCount / 1000);
  const spreadConfidence = reference.tolerance / (stats.stdDev + 0.01);
  const normalizedSpreadConfidence = Math.min(1.0, spreadConfidence);
  
  const confidence = (sampleConfidence * 0.6 + normalizedSpreadConfidence * 0.4);
  
  return {
    biomarker: stats.biomarker,
    category: stats.category,
    adjustment_factor: Math.round(clamped_adjustment * 10000) / 10000,
    bias_correction: Math.round(Math.max(-10, Math.min(10, bias_correction)) * 100) / 100,
    confidence: Math.round(confidence * 100) / 100,
    sample_count: stats.sampleCount,
  };
}

/**
 * Compute calibrations from training data for all biomarker categories
 */
export function computeCalibrationFromData(
  data: any[],
  categoryBiomarkers: Record<string, string[]>
): Record<string, CalibrationResult> {
  const results: Record<string, CalibrationResult> = {};
  
  // Field mappings for each biomarker
  const fieldMappings: Record<string, string> = {
    heart_rate: 'heart_rate',
    respiration_rate: 'respiration_rate',
    blood_pressure_systolic: 'blood_pressure_systolic',
    blood_pressure_diastolic: 'blood_pressure_diastolic',
    spo2: 'spo2',
    temperature: 'temperature',
    hba1c: 'hba1c',
    blood_glucose: 'blood_glucose',
    hemoglobin: 'hemoglobin',
    total_cholesterol: 'total_cholesterol',
    ldl_cholesterol: 'ldl_cholesterol',
    hdl_cholesterol: 'hdl_cholesterol',
    triglycerides: 'triglycerides',
    bilirubin: 'bilirubin',
    creatinine: 'creatinine',
    blood_urea_nitrogen: 'blood_urea_nitrogen',
    sodium: 'sodium',
    potassium: 'potassium',
    chloride: 'chloride',
    bicarbonate: 'bicarbonate',
  };
  
  for (const [_category, biomarkers] of Object.entries(categoryBiomarkers)) {
    for (const biomarker of biomarkers) {
      const fieldPath = fieldMappings[biomarker];
      if (!fieldPath) continue;
      
      const stats = computeStatistics(data, biomarker, fieldPath);
      if (stats && stats.sampleCount >= 10) { // Require at least 10 samples
        results[biomarker] = computeCalibration(stats);
      }
    }
  }
  
  return results;
}
