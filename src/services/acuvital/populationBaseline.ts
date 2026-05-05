/**
 * Population Baseline Service
 * 
 * Provides reference population baselines for when no user data exists.
 * Uses ML-adjusted ranges based on age, sex, and ethnicity demographics.
 */

import type { RiskBandLevel } from '@/config/acuvitalRiskBands.config';

// ============================================================================
// TYPES
// ============================================================================

export interface PopulationBaselineValue {
  metricType: string;
  label: string;
  populationMean: number;
  populationStdDev: number;
  normalRange: { min: number; max: number };
  unit: string;
  riskBand: RiskBandLevel;
  valueRange: string;
  source: 'WHO' | 'NHANES' | 'ML_DERIVED';
  ageAdjusted: boolean;
}

export interface DemographicProfile {
  age?: number;
  sex?: 'male' | 'female';
  ethnicity?: string;
  comorbidities?: string[];
  bmi?: number;
}

// ============================================================================
// POPULATION BASELINE DATA (Reference values from WHO/NHANES/ML)
// ============================================================================

const POPULATION_BASELINES: Record<string, Omit<PopulationBaselineValue, 'metricType'>> = {
  // ==================== VITALS ====================
  heart_rate: {
    label: 'Heart Rate',
    populationMean: 72,
    populationStdDev: 12,
    normalRange: { min: 60, max: 100 },
    unit: 'bpm',
    riskBand: 'Low',
    valueRange: '60-100 bpm',
    source: 'WHO',
    ageAdjusted: true,
  },
  systolic_bp: {
    label: 'Systolic BP',
    populationMean: 120,
    populationStdDev: 15,
    normalRange: { min: 90, max: 120 },
    unit: 'mmHg',
    riskBand: 'Low',
    valueRange: '90-120 mmHg',
    source: 'WHO',
    ageAdjusted: true,
  },
  diastolic_bp: {
    label: 'Diastolic BP',
    populationMean: 80,
    populationStdDev: 10,
    normalRange: { min: 60, max: 80 },
    unit: 'mmHg',
    riskBand: 'Low',
    valueRange: '60-80 mmHg',
    source: 'WHO',
    ageAdjusted: true,
  },
  spo2: {
    label: 'SpO2',
    populationMean: 97,
    populationStdDev: 2,
    normalRange: { min: 95, max: 100 },
    unit: '%',
    riskBand: 'Low',
    valueRange: '95-100%',
    source: 'WHO',
    ageAdjusted: false,
  },
  temperature: {
    label: 'Temperature',
    populationMean: 36.6,
    populationStdDev: 0.5,
    normalRange: { min: 36.1, max: 37.2 },
    unit: '°C',
    riskBand: 'Low',
    valueRange: '36.1-37.2°C',
    source: 'WHO',
    ageAdjusted: false,
  },
  hrv_rmssd: {
    label: 'HRV RMSSD',
    populationMean: 42,
    populationStdDev: 20,
    normalRange: { min: 20, max: 80 },
    unit: 'ms',
    riskBand: 'Low',
    valueRange: '20-80 ms',
    source: 'ML_DERIVED',
    ageAdjusted: true,
  },
  respiratory_rate: {
    label: 'Respiratory Rate',
    populationMean: 16,
    populationStdDev: 3,
    normalRange: { min: 12, max: 20 },
    unit: 'br/min',
    riskBand: 'Low',
    valueRange: '12-20 br/min',
    source: 'WHO',
    ageAdjusted: false,
  },

  // ==================== METABOLIC ====================
  hemoglobin: {
    label: 'Hemoglobin',
    populationMean: 14.0,
    populationStdDev: 1.5,
    normalRange: { min: 12.0, max: 16.0 },
    unit: 'g/dL',
    riskBand: 'Low',
    valueRange: '12.0-16.0 g/dL',
    source: 'WHO',
    ageAdjusted: true,
  },
  hba1c: {
    label: 'HbA1c',
    populationMean: 5.4,
    populationStdDev: 0.4,
    normalRange: { min: 4.0, max: 5.7 },
    unit: '%',
    riskBand: 'Low',
    valueRange: '4.0-5.7%',
    source: 'NHANES',
    ageAdjusted: true,
  },
  blood_glucose: {
    label: 'Blood Glucose',
    populationMean: 95,
    populationStdDev: 12,
    normalRange: { min: 70, max: 100 },
    unit: 'mg/dL',
    riskBand: 'Low',
    valueRange: '70-100 mg/dL',
    source: 'WHO',
    ageAdjusted: false,
  },
  total_cholesterol: {
    label: 'Total Cholesterol',
    populationMean: 190,
    populationStdDev: 35,
    normalRange: { min: 125, max: 200 },
    unit: 'mg/dL',
    riskBand: 'Low',
    valueRange: '<200 mg/dL',
    source: 'NHANES',
    ageAdjusted: true,
  },
  ldl_cholesterol: {
    label: 'LDL',
    populationMean: 100,
    populationStdDev: 30,
    normalRange: { min: 0, max: 100 },
    unit: 'mg/dL',
    riskBand: 'Low',
    valueRange: '<100 mg/dL',
    source: 'NHANES',
    ageAdjusted: true,
  },
  hdl_cholesterol: {
    label: 'HDL',
    populationMean: 55,
    populationStdDev: 12,
    normalRange: { min: 40, max: 60 },
    unit: 'mg/dL',
    riskBand: 'Low',
    valueRange: '>40 mg/dL',
    source: 'NHANES',
    ageAdjusted: true,
  },
  triglycerides: {
    label: 'Triglycerides',
    populationMean: 120,
    populationStdDev: 50,
    normalRange: { min: 0, max: 150 },
    unit: 'mg/dL',
    riskBand: 'Low',
    valueRange: '<150 mg/dL',
    source: 'NHANES',
    ageAdjusted: true,
  },

  // ==================== ELECTROLYTES ====================
  sodium: {
    label: 'Sodium',
    populationMean: 140,
    populationStdDev: 3,
    normalRange: { min: 136, max: 145 },
    unit: 'mEq/L',
    riskBand: 'Low',
    valueRange: '136-145 mEq/L',
    source: 'WHO',
    ageAdjusted: false,
  },
  potassium: {
    label: 'Potassium',
    populationMean: 4.2,
    populationStdDev: 0.4,
    normalRange: { min: 3.5, max: 5.0 },
    unit: 'mEq/L',
    riskBand: 'Low',
    valueRange: '3.5-5.0 mEq/L',
    source: 'WHO',
    ageAdjusted: false,
  },
  chloride: {
    label: 'Chloride',
    populationMean: 102,
    populationStdDev: 3,
    normalRange: { min: 98, max: 106 },
    unit: 'mEq/L',
    riskBand: 'Low',
    valueRange: '98-106 mEq/L',
    source: 'WHO',
    ageAdjusted: false,
  },
  calcium: {
    label: 'Calcium',
    populationMean: 9.5,
    populationStdDev: 0.5,
    normalRange: { min: 8.5, max: 10.5 },
    unit: 'mg/dL',
    riskBand: 'Low',
    valueRange: '8.5-10.5 mg/dL',
    source: 'WHO',
    ageAdjusted: false,
  },
  magnesium: {
    label: 'Magnesium',
    populationMean: 2.0,
    populationStdDev: 0.3,
    normalRange: { min: 1.7, max: 2.4 },
    unit: 'mg/dL',
    riskBand: 'Low',
    valueRange: '1.7-2.4 mg/dL',
    source: 'WHO',
    ageAdjusted: false,
  },

  // ==================== RENAL ====================
  creatinine: {
    label: 'Creatinine',
    populationMean: 1.0,
    populationStdDev: 0.2,
    normalRange: { min: 0.6, max: 1.2 },
    unit: 'mg/dL',
    riskBand: 'Low',
    valueRange: '0.6-1.2 mg/dL',
    source: 'NHANES',
    ageAdjusted: true,
  },
  bun: {
    label: 'BUN',
    populationMean: 15,
    populationStdDev: 5,
    normalRange: { min: 7, max: 20 },
    unit: 'mg/dL',
    riskBand: 'Low',
    valueRange: '7-20 mg/dL',
    source: 'NHANES',
    ageAdjusted: true,
  },
  egfr: {
    label: 'eGFR',
    populationMean: 95,
    populationStdDev: 20,
    normalRange: { min: 90, max: 120 },
    unit: 'mL/min/1.73m²',
    riskBand: 'Low',
    valueRange: '>90 mL/min/1.73m²',
    source: 'NHANES',
    ageAdjusted: true,
  },

  // ==================== NEURO & CIRCADIAN ====================
  circadian_rai: {
    label: 'Circadian RAI',
    populationMean: 0.85,
    populationStdDev: 0.1,
    normalRange: { min: 0.7, max: 1.0 },
    unit: 'index',
    riskBand: 'Low',
    valueRange: '0.7-1.0',
    source: 'ML_DERIVED',
    ageAdjusted: true,
  },
  stress_level: {
    label: 'Stress Level',
    populationMean: 3.5,
    populationStdDev: 2.0,
    normalRange: { min: 0, max: 5 },
    unit: 'score',
    riskBand: 'Low',
    valueRange: '0-5',
    source: 'ML_DERIVED',
    ageAdjusted: false,
  },
  fatigue: {
    label: 'Fatigue',
    populationMean: 3.0,
    populationStdDev: 2.0,
    normalRange: { min: 0, max: 4 },
    unit: 'score',
    riskBand: 'Low',
    valueRange: '0-4',
    source: 'ML_DERIVED',
    ageAdjusted: true,
  },
  fall_risk: {
    label: 'Fall Risk',
    populationMean: 1.5,
    populationStdDev: 1.0,
    normalRange: { min: 0, max: 3 },
    unit: 'score',
    riskBand: 'Low',
    valueRange: '0-3',
    source: 'ML_DERIVED',
    ageAdjusted: true,
  },
  parkinsonian_cue: {
    label: 'Parkinsonian Cue',
    populationMean: 0.5,
    populationStdDev: 0.5,
    normalRange: { min: 0, max: 2 },
    unit: 'score',
    riskBand: 'Low',
    valueRange: '0-2',
    source: 'ML_DERIVED',
    ageAdjusted: true,
  },

  // ==================== RESPIRATORY ====================
  respiration_rate: {
    label: 'Respiration Rate',
    populationMean: 16,
    populationStdDev: 3,
    normalRange: { min: 12, max: 20 },
    unit: 'br/min',
    riskBand: 'Low',
    valueRange: '12-20 br/min',
    source: 'WHO',
    ageAdjusted: false,
  },
  breathing_pattern: {
    label: 'Breathing Pattern',
    populationMean: 0.9,
    populationStdDev: 0.1,
    normalRange: { min: 0.8, max: 1.0 },
    unit: 'regularity',
    riskBand: 'Low',
    valueRange: '0.8-1.0',
    source: 'ML_DERIVED',
    ageAdjusted: false,
  },
  respiratory_strain: {
    label: 'Respiratory Strain',
    populationMean: 1.5,
    populationStdDev: 1.0,
    normalRange: { min: 0, max: 3 },
    unit: 'score',
    riskBand: 'Low',
    valueRange: '0-3',
    source: 'ML_DERIVED',
    ageAdjusted: false,
  },
};

// ============================================================================
// CATEGORY METRICS MAPPING
// ============================================================================

export const CATEGORY_METRICS: Record<string, string[]> = {
  vitals: ['heart_rate', 'systolic_bp', 'diastolic_bp', 'spo2', 'temperature', 'hrv_rmssd', 'respiratory_rate'],
  metabolic: ['hemoglobin', 'hba1c', 'blood_glucose', 'total_cholesterol'],
  electrolytes: ['sodium', 'potassium', 'chloride', 'calcium', 'magnesium'],
  renal: ['creatinine', 'bun', 'egfr'],
  neuro: ['circadian_rai', 'stress_level', 'fatigue', 'fall_risk', 'parkinsonian_cue'],
  respiratory: ['respiration_rate', 'breathing_pattern', 'respiratory_strain'],
};

// ============================================================================
// MAIN API
// ============================================================================

/**
 * Get population baseline for a specific metric
 * Applies adjustment chain: age → sex → ethnicity → BMI → comorbidities
 */
export function getPopulationBaseline(
  metricType: string, 
  demographics?: DemographicProfile
): PopulationBaselineValue | null {
  const baseline = POPULATION_BASELINES[metricType];
  if (!baseline) return null;

  let adjustedBaseline = { ...baseline, metricType };

  if (!demographics) return adjustedBaseline;

  // Step 1: Age adjustment
  if (demographics.age && baseline.ageAdjusted) {
    adjustedBaseline = applyAgeAdjustment(adjustedBaseline, demographics.age);
  }

  // Step 2: Sex adjustment
  if (demographics.sex) {
    adjustedBaseline = applySexAdjustmentToBaseline(adjustedBaseline, demographics.sex);
  }

  // Step 3: BMI adjustment
  if (demographics.bmi && demographics.bmi > 10) {
    adjustedBaseline = applyBMIAdjustmentToBaseline(adjustedBaseline, demographics.bmi);
  }

  // Step 4: Comorbidity adjustment
  if (demographics.comorbidities && demographics.comorbidities.length > 0) {
    adjustedBaseline = applyComorbidityAdjustmentToBaseline(adjustedBaseline, demographics.comorbidities);
  }

  return adjustedBaseline;
}

/**
 * Apply sex-based adjustment to a baseline
 */
function applySexAdjustmentToBaseline(
  baseline: PopulationBaselineValue,
  sex: 'male' | 'female'
): PopulationBaselineValue {
  const adjusted = { ...baseline };
  const metric = baseline.metricType;

  if (sex === 'female') {
    if (metric === 'hemoglobin') {
      adjusted.populationMean -= 1.5;
      adjusted.normalRange = { min: 11.0, max: 14.0 };
    }
    if (metric === 'creatinine') {
      adjusted.populationMean *= 0.85;
      adjusted.normalRange = { min: adjusted.normalRange.min * 0.85, max: adjusted.normalRange.max * 0.85 };
    }
    if (metric === 'heart_rate') adjusted.populationMean += 2;
    if (metric === 'systolic_bp') adjusted.populationMean -= 4;
    if (metric === 'diastolic_bp') adjusted.populationMean -= 2;
  } else {
    if (metric === 'heart_rate') adjusted.populationMean -= 2;
    if (metric === 'systolic_bp') adjusted.populationMean += 4;
    if (metric === 'diastolic_bp') adjusted.populationMean += 2;
  }

  return adjusted;
}

/**
 * Apply BMI-based adjustment to a baseline
 */
function applyBMIAdjustmentToBaseline(
  baseline: PopulationBaselineValue,
  bmi: number
): PopulationBaselineValue {
  const adjusted = { ...baseline };
  const metric = baseline.metricType;

  if (bmi > 30) {
    if (metric === 'systolic_bp') { adjusted.populationMean += 5; adjusted.normalRange = { ...adjusted.normalRange, max: adjusted.normalRange.max + 5 }; }
    if (metric === 'diastolic_bp') { adjusted.populationMean += 3; adjusted.normalRange = { ...adjusted.normalRange, max: adjusted.normalRange.max + 3 }; }
    if (metric === 'heart_rate') adjusted.populationMean += 3;
    if (metric === 'blood_glucose') { adjusted.populationMean += 5; adjusted.normalRange = { ...adjusted.normalRange, max: adjusted.normalRange.max + 5 }; }
  } else if (bmi < 18.5) {
    if (metric === 'systolic_bp') { adjusted.populationMean -= 5; adjusted.normalRange = { ...adjusted.normalRange, min: adjusted.normalRange.min - 5 }; }
    if (metric === 'hemoglobin') { adjusted.populationMean -= 0.5; adjusted.normalRange = { ...adjusted.normalRange, min: adjusted.normalRange.min - 0.5 }; }
  }

  return adjusted;
}

/**
 * Apply comorbidity-based adjustment to a baseline
 */
function applyComorbidityAdjustmentToBaseline(
  baseline: PopulationBaselineValue,
  conditions: string[]
): PopulationBaselineValue {
  const adjusted = { ...baseline, normalRange: { ...baseline.normalRange } };
  const metric = baseline.metricType;

  for (const condition of conditions) {
    switch (condition) {
      case 'hypertension':
        if (metric === 'systolic_bp') adjusted.normalRange.max += 10;
        if (metric === 'diastolic_bp') adjusted.normalRange.max += 5;
        if (metric === 'heart_rate') adjusted.populationMean += 3;
        break;
      case 'type_2_diabetes':
        if (metric === 'blood_glucose') { adjusted.populationMean += 15; adjusted.normalRange.max += 20; }
        if (metric === 'hba1c') { adjusted.populationMean += 0.8; adjusted.normalRange.max += 1.0; }
        break;
      case 'prediabetes':
        if (metric === 'blood_glucose') { adjusted.populationMean += 8; adjusted.normalRange.max += 10; }
        if (metric === 'hba1c') { adjusted.populationMean += 0.3; adjusted.normalRange.max += 0.4; }
        break;
      case 'copd':
        if (metric === 'spo2') { adjusted.populationMean = Math.min(adjusted.populationMean, 95); adjusted.normalRange.min = 92; }
        if (metric === 'respiratory_rate' || metric === 'respiration_rate') { adjusted.populationMean += 2; adjusted.normalRange.max += 2; }
        break;
      case 'asthma':
        if (metric === 'respiratory_rate' || metric === 'respiration_rate') adjusted.normalRange.max += 2;
        break;
      case 'anemia':
        if (metric === 'hemoglobin') { adjusted.populationMean -= 1.5; adjusted.normalRange.min -= 2.0; }
        break;
    }
  }

  return adjusted;
}

/**
 * Get all population baselines for a category
 */
export function getCategoryPopulationBaselines(
  category: string,
  demographics?: DemographicProfile
): PopulationBaselineValue[] {
  const metrics = CATEGORY_METRICS[category] || [];
  return metrics
    .map(metric => getPopulationBaseline(metric, demographics))
    .filter((b): b is PopulationBaselineValue => b !== null);
}

/**
 * Get all population baselines
 */
export function getAllPopulationBaselines(
  demographics?: DemographicProfile
): Map<string, PopulationBaselineValue> {
  const map = new Map<string, PopulationBaselineValue>();
  
  Object.keys(POPULATION_BASELINES).forEach(metric => {
    const baseline = getPopulationBaseline(metric, demographics);
    if (baseline) {
      map.set(metric, baseline);
    }
  });

  return map;
}

/**
 * Apply age-based adjustment to baseline values
 */
function applyAgeAdjustment(
  baseline: PopulationBaselineValue & { metricType: string },
  age: number
): PopulationBaselineValue {
  // Age adjustment factors (simplified ML-derived)
  const ageFactors: Record<string, { meanShift: number; stdDevIncrease: number }> = {
    heart_rate: { meanShift: age > 60 ? 5 : 0, stdDevIncrease: age > 60 ? 0.1 : 0 },
    systolic_bp: { meanShift: Math.max(0, (age - 40) * 0.5), stdDevIncrease: age > 50 ? 0.15 : 0 },
    diastolic_bp: { meanShift: Math.max(0, (age - 40) * 0.2), stdDevIncrease: age > 50 ? 0.1 : 0 },
    egfr: { meanShift: -Math.max(0, (age - 40) * 0.8), stdDevIncrease: age > 60 ? 0.2 : 0 },
    hemoglobin: { meanShift: age > 65 ? -0.5 : 0, stdDevIncrease: 0 },
    hba1c: { meanShift: age > 60 ? 0.2 : 0, stdDevIncrease: age > 60 ? 0.1 : 0 },
    fall_risk: { meanShift: age > 65 ? 1.5 : age > 50 ? 0.5 : 0, stdDevIncrease: age > 65 ? 0.3 : 0 },
  };

  const factor = ageFactors[baseline.metricType];
  if (!factor) return baseline;

  return {
    ...baseline,
    populationMean: baseline.populationMean + factor.meanShift,
    populationStdDev: baseline.populationStdDev * (1 + factor.stdDevIncrease),
  };
}

/**
 * Format source for display
 */
export function formatBaselineSource(source: PopulationBaselineValue['source']): string {
  const labels: Record<PopulationBaselineValue['source'], string> = {
    WHO: 'WHO Guidelines',
    NHANES: 'NHANES Reference',
    ML_DERIVED: 'ML Inference',
  };
  return labels[source];
}
