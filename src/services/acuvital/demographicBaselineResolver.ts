/**
 * AcuVital One - Demographic Baseline Resolver
 * 
 * Pulls patient demographics from Profile and Health Data tables,
 * then computes demographically-adjusted population baselines.
 * 
 * This is the single entry point connecting patient data to baseline calculation.
 * Graceful degradation: every field is optional. Missing fields use generic WHO/NHANES values.
 */

import { 
  mapNationalityToEthnicity, 
  computeAgeBand, 
  computeAge, 
  mapGenderToBiologicalSex,
  mapComorbiditesToConditions,
  calculateBMI,
  type ClinicalCondition,
} from './demographicMapping';
import { 
  ETHNICITY_BASELINES, 
  AGE_MODIFICATIONS, 
  SEX_MODIFICATIONS, 
  getAdjustedBaseline 
} from '@/services/vitalfusion/governed/ethnicityBaselines';
import type { Ethnicity, GovernedAgeBand, BiologicalSex, EthnicityBaseline } from '@/types/governedSyntheticData';

// ============================================================================
// TYPES
// ============================================================================

/** Input demographics from profile and health data */
export interface DemographicInput {
  gender?: string | null;
  nationality?: string | null;
  dateOfBirth?: string | null;
  bmi?: number | null;
  heightCm?: number | null;
  weightKg?: number | null;
  comorbidities?: any[]; // Raw comorbidity records from DB
}

/** Per-metric adjusted baseline */
export interface AdjustedMetricBaseline {
  populationMean: number;
  normalMin: number;
  normalMax: number;
  unit: string;
}

/** Complete set of adjusted baselines */
export interface DemographicAdjustedBaselines {
  // Vitals
  heart_rate: AdjustedMetricBaseline;
  systolic_bp: AdjustedMetricBaseline;
  diastolic_bp: AdjustedMetricBaseline;
  spo2: AdjustedMetricBaseline;
  respiratory_rate: AdjustedMetricBaseline;
  temperature: AdjustedMetricBaseline;
  
  // Metabolic
  hemoglobin: AdjustedMetricBaseline;
  hba1c: AdjustedMetricBaseline;
  glucose: AdjustedMetricBaseline;
  cholesterol: AdjustedMetricBaseline;
  
  // Neuro / Respiratory / Circadian (scores)
  neuro_risk: AdjustedMetricBaseline;
  respiratory_risk: AdjustedMetricBaseline;
  
  /** Which demographic fields were available */
  demographicFieldsUsed: string[];
  /** Whether any demographic adjustment was applied */
  demographicAdjustmentApplied: boolean;
}

// ============================================================================
// DEFAULT GENERIC BASELINES (WHO/NHANES reference, no demographic adjustment)
// ============================================================================

const GENERIC_BASELINES: Record<string, AdjustedMetricBaseline> = {
  heart_rate:       { populationMean: 72,    normalMin: 60,    normalMax: 80,   unit: 'bpm' },
  systolic_bp:      { populationMean: 115,   normalMin: 100,   normalMax: 120,  unit: 'mmHg' },
  diastolic_bp:     { populationMean: 75,    normalMin: 65,    normalMax: 80,   unit: 'mmHg' },
  spo2:             { populationMean: 97,    normalMin: 95,    normalMax: 100,  unit: '%' },
  respiratory_rate: { populationMean: 14,    normalMin: 12,    normalMax: 18,   unit: 'br/min' },
  temperature:      { populationMean: 36.8,  normalMin: 36.1,  normalMax: 37.2, unit: '°C' },
  hemoglobin:       { populationMean: 14.5,  normalMin: 13.5,  normalMax: 15.5, unit: 'g/dL' },
  hba1c:            { populationMean: 5.4,   normalMin: 4.8,   normalMax: 5.6,  unit: '%' },
  glucose:          { populationMean: 90,    normalMin: 70,    normalMax: 100,  unit: 'mg/dL' },
  cholesterol:      { populationMean: 180,   normalMin: 0,     normalMax: 200,  unit: 'mg/dL' },
  neuro_risk:       { populationMean: 20,    normalMin: 0,     normalMax: 30,   unit: 'score' },
  respiratory_risk: { populationMean: 20,    normalMin: 0,     normalMax: 30,   unit: 'score' },
};

// ============================================================================
// RESOLVER
// ============================================================================

/**
 * Resolve demographically-adjusted population baselines from patient data.
 * 
 * Adjustment chain: ethnicity → age → sex → BMI → comorbidities
 * Each step is optional; missing data skips that adjustment.
 */
export function resolveDemographicBaselines(input: DemographicInput): DemographicAdjustedBaselines {
  const fieldsUsed: string[] = [];
  
  // Resolve each demographic dimension
  const ethnicity = mapNationalityToEthnicity(input.nationality);
  const ageBand = computeAgeBand(input.dateOfBirth);
  const age = computeAge(input.dateOfBirth);
  const sex = mapGenderToBiologicalSex(input.gender);
  const bmi = input.bmi ?? calculateBMI(input.heightCm ?? null, input.weightKg ?? null);
  const conditions = mapComorbiditesToConditions(input.comorbidities || []);
  
  if (ethnicity) fieldsUsed.push('ethnicity');
  if (ageBand) fieldsUsed.push('age');
  if (sex) fieldsUsed.push('sex');
  if (bmi && bmi > 10) fieldsUsed.push('bmi');
  if (conditions.length > 0) fieldsUsed.push('comorbidities');
  
  // Start with generic baselines
  const baselines = Object.fromEntries(
    Object.entries(GENERIC_BASELINES).map(([k, v]) => [k, { ...v }])
  ) as Record<string, AdjustedMetricBaseline>;
  
  // Step 1: Apply ethnicity baselines if available
  if (ethnicity) {
    const effectiveAgeBand: GovernedAgeBand = ageBand || '41-55';
    const effectiveSex: BiologicalSex = sex || 'male';
    const effectiveAge = age || 45;
    
    const adjusted = getAdjustedBaseline(ethnicity, effectiveAgeBand, effectiveSex, effectiveAge);
    
    // Map ethnicity baseline values to our metric structure
    applyEthnicityToBaselines(baselines, adjusted, sex);
  } else {
    // No ethnicity, but we can still apply age and sex adjustments directly
    if (age && ageBand) {
      applyAgeOnlyAdjustments(baselines, ageBand, age);
    }
    if (sex) {
      applySexOnlyAdjustments(baselines, sex);
    }
  }
  
  // Step 2: Apply BMI adjustments
  if (bmi && bmi > 10) {
    applyBMIAdjustments(baselines, bmi);
  }
  
  // Step 3: Apply comorbidity adjustments
  if (conditions.length > 0) {
    applyComorbidityAdjustments(baselines, conditions);
  }
  
  return {
    heart_rate: baselines.heart_rate,
    systolic_bp: baselines.systolic_bp,
    diastolic_bp: baselines.diastolic_bp,
    spo2: baselines.spo2,
    respiratory_rate: baselines.respiratory_rate,
    temperature: baselines.temperature,
    hemoglobin: baselines.hemoglobin,
    hba1c: baselines.hba1c,
    glucose: baselines.glucose,
    cholesterol: baselines.cholesterol,
    neuro_risk: baselines.neuro_risk,
    respiratory_risk: baselines.respiratory_risk,
    demographicFieldsUsed: fieldsUsed,
    demographicAdjustmentApplied: fieldsUsed.length > 0,
  };
}

// ============================================================================
// ADJUSTMENT FUNCTIONS
// ============================================================================

function applyEthnicityToBaselines(
  baselines: Record<string, AdjustedMetricBaseline>,
  adjusted: EthnicityBaseline,
  sex: BiologicalSex | null
): void {
  // Vitals
  baselines.heart_rate.populationMean = adjusted.vitals.hr_base;
  baselines.heart_rate.normalMin = adjusted.vitals.hr_base - 12;
  baselines.heart_rate.normalMax = adjusted.vitals.hr_base + 8;
  
  baselines.systolic_bp.populationMean = adjusted.vitals.sbp_base;
  baselines.systolic_bp.normalMin = adjusted.vitals.sbp_base - 15;
  baselines.systolic_bp.normalMax = adjusted.vitals.sbp_base + 5;
  
  baselines.diastolic_bp.populationMean = adjusted.vitals.dbp_base;
  baselines.diastolic_bp.normalMin = adjusted.vitals.dbp_base - 10;
  baselines.diastolic_bp.normalMax = adjusted.vitals.dbp_base + 5;
  
  baselines.spo2.populationMean = adjusted.vitals.spo2_base;
  baselines.respiratory_rate.populationMean = adjusted.vitals.rr_base;
  baselines.temperature.populationMean = adjusted.vitals.temp_base;
  
  // Metabolic
  const hb = sex === 'female' ? adjusted.metabolic.hemoglobin_female : adjusted.metabolic.hemoglobin_male;
  baselines.hemoglobin.populationMean = hb;
  baselines.hemoglobin.normalMin = hb - 1.5;
  baselines.hemoglobin.normalMax = hb + 1.5;
  
  baselines.hba1c.populationMean = adjusted.metabolic.hba1c_base;
  baselines.hba1c.normalMin = adjusted.metabolic.hba1c_base - 0.6;
  baselines.hba1c.normalMax = adjusted.metabolic.hba1c_base + 0.2;
  
  baselines.glucose.populationMean = adjusted.metabolic.fasting_glucose_base;
  baselines.glucose.normalMin = adjusted.metabolic.fasting_glucose_base - 22;
  baselines.glucose.normalMax = adjusted.metabolic.fasting_glucose_base + 2;
}

function applyAgeOnlyAdjustments(
  baselines: Record<string, AdjustedMetricBaseline>,
  ageBand: GovernedAgeBand,
  age: number
): void {
  const ageMod = AGE_MODIFICATIONS[ageBand];
  
  baselines.systolic_bp.populationMean = Math.round(baselines.systolic_bp.populationMean * ageMod.sbp_factor);
  baselines.diastolic_bp.populationMean = Math.round(baselines.diastolic_bp.populationMean * ageMod.dbp_factor);
  baselines.heart_rate.populationMean = Math.round(baselines.heart_rate.populationMean * ageMod.hr_factor);
  
  // Widen ranges for elderly
  if (age > 65) {
    baselines.systolic_bp.normalMax += 10;
    baselines.heart_rate.normalMin -= 5;
  }
}

function applySexOnlyAdjustments(
  baselines: Record<string, AdjustedMetricBaseline>,
  sex: BiologicalSex
): void {
  const sexMod = SEX_MODIFICATIONS[sex];
  
  baselines.systolic_bp.populationMean += sexMod.sbp_offset;
  baselines.diastolic_bp.populationMean += sexMod.dbp_offset;
  baselines.heart_rate.populationMean += sexMod.hr_offset;
  
  if (sex === 'female') {
    baselines.hemoglobin.populationMean = 12.5;
    baselines.hemoglobin.normalMin = 11.0;
    baselines.hemoglobin.normalMax = 14.0;
  }
}

function applyBMIAdjustments(
  baselines: Record<string, AdjustedMetricBaseline>,
  bmi: number
): void {
  if (bmi > 30) {
    // Obese: shift cardiovascular and metabolic baselines up
    baselines.systolic_bp.populationMean += 5;
    baselines.systolic_bp.normalMax += 5;
    baselines.diastolic_bp.populationMean += 3;
    baselines.diastolic_bp.normalMax += 3;
    baselines.heart_rate.populationMean += 3;
    baselines.glucose.populationMean += 5;
    baselines.glucose.normalMax += 5;
  } else if (bmi < 18.5) {
    // Underweight: lower BP, lower hemoglobin floor
    baselines.systolic_bp.populationMean -= 5;
    baselines.systolic_bp.normalMin -= 5;
    baselines.diastolic_bp.populationMean -= 3;
    baselines.hemoglobin.populationMean -= 0.5;
    baselines.hemoglobin.normalMin -= 0.5;
  }
}

function applyComorbidityAdjustments(
  baselines: Record<string, AdjustedMetricBaseline>,
  conditions: ClinicalCondition[]
): void {
  for (const condition of conditions) {
    switch (condition) {
      case 'hypertension':
        baselines.systolic_bp.normalMax += 10;
        baselines.diastolic_bp.normalMax += 5;
        baselines.heart_rate.populationMean += 3;
        break;
        
      case 'type_2_diabetes':
        baselines.glucose.populationMean += 15;
        baselines.glucose.normalMax += 20;
        baselines.hba1c.populationMean += 0.8;
        baselines.hba1c.normalMax += 1.0;
        break;
        
      case 'prediabetes':
        baselines.glucose.populationMean += 8;
        baselines.glucose.normalMax += 10;
        baselines.hba1c.populationMean += 0.3;
        baselines.hba1c.normalMax += 0.4;
        break;
        
      case 'metabolic_syndrome':
        baselines.glucose.normalMax += 5;
        baselines.cholesterol.normalMax += 20;
        break;
        
      case 'copd':
        baselines.spo2.normalMin = Math.min(baselines.spo2.normalMin, 92);
        baselines.spo2.populationMean = Math.min(baselines.spo2.populationMean, 95);
        baselines.respiratory_rate.populationMean += 2;
        baselines.respiratory_rate.normalMax += 2;
        baselines.respiratory_risk.populationMean += 10;
        break;
        
      case 'asthma':
        baselines.respiratory_rate.normalMax += 2;
        baselines.respiratory_risk.populationMean += 5;
        break;
        
      case 'ckd':
        // Shift hemoglobin down, widen range
        baselines.hemoglobin.populationMean -= 1.0;
        baselines.hemoglobin.normalMin -= 1.0;
        break;
        
      case 'anemia':
        baselines.hemoglobin.populationMean -= 1.5;
        baselines.hemoglobin.normalMin -= 2.0;
        baselines.spo2.normalMin = Math.min(baselines.spo2.normalMin, 93);
        break;
    }
  }
}