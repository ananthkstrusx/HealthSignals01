/**
 * Elderly Physiology Engine (80+)
 * Implements nonlinear aging effects specific to elderly cohorts
 * 
 * Key effects modeled:
 * - Nonlinear renal aging (accelerated eGFR decline)
 * - Autonomic decline (reduced HRV, BP variability)
 * - Sarcopenia effects (altered metabolic baselines)
 * - Circadian dampening (reduced nocturnal dipping)
 */

import {
  GovernedAgeBand,
  BiologicalSex,
  StabilityProfile,
  VitalsFeatures,
  RenalFeatures,
  MetabolicFeatures,
  NeuroCircadianFeatures,
  EthnicityBaseline,
} from '@/types/governedSyntheticData';
import { ELDERLY_NONLINEAR_EFFECTS } from './ethnicityBaselines';

/**
 * Elderly-specific parameters by years over 80
 */
interface ElderlyAgingParameters {
  egfr_annual_decline: number;
  hrv_reduction_factor: number;
  muscle_mass_factor: number;
  nocturnal_dip_dampening: number;
  sleep_fragmentation: number;
  fatigue_baseline: number;
  medication_sensitivity: number;
  fall_risk_factor: number;
}

/**
 * Get elderly-specific aging parameters
 */
export function getElderlyAgingParameters(exactAge: number): ElderlyAgingParameters {
  const yearsOver80 = Math.max(0, exactAge - 80);
  
  // Nonlinear progression - effects accelerate with age
  const accelerationFactor = 1 + (yearsOver80 * 0.1);  // 10% acceleration per year

  return {
    // eGFR declines ~3-5 ml/min/year after 80, accelerating
    egfr_annual_decline: 4 * accelerationFactor,
    
    // HRV continues to decline
    hrv_reduction_factor: Math.max(0.2, 1 - (yearsOver80 * 0.05)),
    
    // Sarcopenia progression
    muscle_mass_factor: Math.max(0.6, 1 - (yearsOver80 * 0.025)),
    
    // Circadian rhythm dampening
    nocturnal_dip_dampening: Math.max(0.3, 1 - (yearsOver80 * 0.04)),
    
    // Sleep fragmentation increases
    sleep_fragmentation: Math.min(0.4, yearsOver80 * 0.03),
    
    // Baseline fatigue increases
    fatigue_baseline: Math.min(60, 30 + yearsOver80 * 2),
    
    // Medication sensitivity increases
    medication_sensitivity: 1 + (yearsOver80 * 0.08),
    
    // Fall risk increases (affects orthostatic measurements)
    fall_risk_factor: 1 + (yearsOver80 * 0.12),
  };
}

/**
 * Apply elderly renal aging effects
 */
export function applyElderlyRenalAging(
  baseRenal: RenalFeatures,
  exactAge: number,
  biologicalSex: BiologicalSex,
  timelineDays: number
): RenalFeatures {
  if (exactAge < 80) return baseRenal;

  const params = getElderlyAgingParameters(exactAge);
  const yearsInTimeline = timelineDays / 365;

  // Calculate cumulative eGFR decline over timeline
  const egfrDecline = params.egfr_annual_decline * yearsInTimeline;
  
  // eGFR decline is nonlinear - accelerates at lower values
  const currentEgfr = baseRenal.egfr - egfrDecline;
  const nonlinearAdjustment = currentEgfr < 45 ? 1.3 : (currentEgfr < 60 ? 1.15 : 1.0);
  
  const adjustedEgfr = Math.max(15, currentEgfr / nonlinearAdjustment);

  // Creatinine rises inversely with eGFR decline
  const creatinineRise = (baseRenal.egfr - adjustedEgfr) * 0.015;
  
  // BUN rises with renal decline
  const bunRise = (baseRenal.egfr - adjustedEgfr) * 0.3;

  // Fluid balance becomes less stable
  const fluidBalanceVariance = params.muscle_mass_factor < 0.8 ? 1.3 : 1.0;

  return {
    serum_creatinine: Math.min(4.0, baseRenal.serum_creatinine + creatinineRise),
    egfr: Math.round(adjustedEgfr),
    bun: Math.min(50, baseRenal.bun + bunRise),
    urine_acr: baseRenal.urine_acr * (adjustedEgfr < 45 ? 1.5 : 1.0),
    fluid_balance_proxy: baseRenal.fluid_balance_proxy * fluidBalanceVariance,
  };
}

/**
 * Apply elderly autonomic decline effects
 */
export function applyElderlyAutonomicDecline(
  baseVitals: Partial<VitalsFeatures>,
  exactAge: number,
  stabilityProfile: StabilityProfile
): Partial<VitalsFeatures> {
  if (exactAge < 80 || !baseVitals.hrv_rmssd) return baseVitals;

  const params = getElderlyAgingParameters(exactAge);

  // HRV is significantly reduced
  const adjustedHrvRmssd = baseVitals.hrv_rmssd * params.hrv_reduction_factor;
  
  // LF/HF ratio shifts (sympathetic dominance)
  const adjustedLfHf = baseVitals.hrv_lf_hf 
    ? baseVitals.hrv_lf_hf * 1.3  // Increased sympathetic tone
    : undefined;

  // Heart rate variability decreases - more stable but less adaptive
  const stabilityReduction = stabilityProfile === 'highly_volatile' ? 0.7 : 0.85;

  return {
    ...baseVitals,
    hrv_rmssd: Math.max(8, adjustedHrvRmssd * stabilityReduction),
    hrv_lf_hf: adjustedLfHf ? Math.min(4.0, adjustedLfHf) : undefined,
    // HR slightly lower in elderly
    heart_rate: baseVitals.heart_rate 
      ? Math.max(50, baseVitals.heart_rate * 0.95)
      : undefined,
  };
}

/**
 * Apply elderly circadian dampening effects
 */
export function applyElderlyCircadianDampening(
  baseCircadian: Partial<NeuroCircadianFeatures>,
  exactAge: number
): Partial<NeuroCircadianFeatures> {
  if (exactAge < 80) return baseCircadian;

  const params = getElderlyAgingParameters(exactAge);

  return {
    ...baseCircadian,
    // Sleep efficiency drops
    sleep_efficiency: baseCircadian.sleep_efficiency
      ? Math.max(50, baseCircadian.sleep_efficiency * (1 - params.sleep_fragmentation))
      : undefined,
    // Sleep duration may increase (less efficient, more time in bed)
    sleep_duration: baseCircadian.sleep_duration
      ? baseCircadian.sleep_duration * 0.95  // Actually in bed longer but less efficient
      : undefined,
    // BP dipping is reduced
    bp_dipping_percent: baseCircadian.bp_dipping_percent
      ? baseCircadian.bp_dipping_percent * params.nocturnal_dip_dampening
      : undefined,
    // Cortisol rhythm flattens
    cortisol_rhythm_proxy: baseCircadian.cortisol_rhythm_proxy
      ? baseCircadian.cortisol_rhythm_proxy * 0.7
      : undefined,
    // Autonomic tone decreases
    autonomic_tone: baseCircadian.autonomic_tone
      ? baseCircadian.autonomic_tone * params.hrv_reduction_factor
      : undefined,
    // Fatigue increases
    fatigue_index: Math.max(
      baseCircadian.fatigue_index || 30,
      params.fatigue_baseline
    ),
    // Cognitive load capacity decreases
    cognitive_load_proxy: baseCircadian.cognitive_load_proxy
      ? baseCircadian.cognitive_load_proxy * 0.85
      : undefined,
  };
}

/**
 * Apply sarcopenia effects on metabolic markers
 */
export function applySarcopeniaEffects(
  baseMetabolic: Partial<MetabolicFeatures>,
  exactAge: number,
  biologicalSex: BiologicalSex
): Partial<MetabolicFeatures> {
  if (exactAge < 80) return baseMetabolic;

  const params = getElderlyAgingParameters(exactAge);
  
  // Sex-specific sarcopenia progression
  const sarcopeniaMultiplier = biologicalSex === 'male' 
    ? params.muscle_mass_factor 
    : params.muscle_mass_factor * 1.1;  // Women lose muscle mass slower

  return {
    ...baseMetabolic,
    // Hemoglobin may decrease with sarcopenia
    hemoglobin: baseMetabolic.hemoglobin
      ? baseMetabolic.hemoglobin * (0.95 + sarcopeniaMultiplier * 0.05)
      : undefined,
    // Insulin resistance may worsen with muscle loss
    insulin_resistance_proxy: baseMetabolic.insulin_resistance_proxy
      ? baseMetabolic.insulin_resistance_proxy * (1 + (1 - sarcopeniaMultiplier) * 0.5)
      : undefined,
    // Glycemic variability increases
    glycemic_variability_index: baseMetabolic.glycemic_variability_index
      ? baseMetabolic.glycemic_variability_index * 1.2
      : undefined,
  };
}

/**
 * Apply elderly medication sensitivity
 */
export function applyElderlyMedicationSensitivity(
  medicationEffect: number,
  exactAge: number,
  medicationType: string
): number {
  if (exactAge < 80) return medicationEffect;

  const params = getElderlyAgingParameters(exactAge);
  
  // Different medication classes have different elderly sensitivities
  let classMultiplier = 1.0;
  switch (medicationType) {
    case 'diuretic':
      classMultiplier = 1.3;  // Higher dehydration/electrolyte risk
      break;
    case 'beta_blocker':
      classMultiplier = 1.2;  // Bradycardia risk
      break;
    case 'ace_inhibitor':
    case 'arb':
      classMultiplier = 1.15;  // Renal effects
      break;
    case 'statin':
      classMultiplier = 1.1;  // Myopathy risk
      break;
    case 'insulin':
      classMultiplier = 1.4;  // Hypoglycemia risk
      break;
    default:
      classMultiplier = 1.1;
  }

  return medicationEffect * params.medication_sensitivity * classMultiplier;
}

/**
 * Generate elderly-specific orthostatic hypotension risk
 */
export function generateElderlyOrthostaticRisk(
  exactAge: number,
  baseSbp: number,
  medications: string[]
): { sbp_drop: number; recovery_seconds: number; fall_risk: number } {
  if (exactAge < 80) {
    return { sbp_drop: 10, recovery_seconds: 30, fall_risk: 0.02 };
  }

  const params = getElderlyAgingParameters(exactAge);
  
  // Base orthostatic drop increases with age
  let baseDrop = 15 + (exactAge - 80) * 1.5;
  
  // Medications increase risk
  const diureticCount = medications.filter(m => 
    m.includes('diuretic') || m.includes('furosemide') || m.includes('hydrochlorothiazide')
  ).length;
  const antihypertensiveCount = medications.filter(m =>
    m.includes('ace') || m.includes('arb') || m.includes('amlodipine')
  ).length;
  
  baseDrop += diureticCount * 5 + antihypertensiveCount * 3;

  // Recovery time increases with age
  const recoverySeconds = 60 + (exactAge - 80) * 10 + diureticCount * 15;

  // Fall risk calculation
  const fallRisk = Math.min(0.3, 
    0.05 * params.fall_risk_factor + 
    (baseDrop > 30 ? 0.1 : 0) +
    (recoverySeconds > 120 ? 0.05 : 0)
  );

  return {
    sbp_drop: Math.min(50, baseDrop),
    recovery_seconds: Math.min(300, recoverySeconds),
    fall_risk: fallRisk,
  };
}

/**
 * Check if individual should be classified as frail elderly
 */
export function assessFrailtyStatus(
  exactAge: number,
  egfr: number,
  hemoglobin: number,
  biologicalSex: BiologicalSex,
  muscleProxy: number
): { is_frail: boolean; frailty_score: number; components: string[] } {
  if (exactAge < 75) {
    return { is_frail: false, frailty_score: 0, components: [] };
  }

  const components: string[] = [];
  let score = 0;

  // Age component
  if (exactAge >= 85) {
    score += 2;
    components.push('advanced_age');
  } else if (exactAge >= 80) {
    score += 1;
  }

  // Renal component
  if (egfr < 30) {
    score += 2;
    components.push('severe_ckd');
  } else if (egfr < 45) {
    score += 1;
    components.push('moderate_ckd');
  }

  // Anemia component (sex-specific thresholds)
  const hbThreshold = biologicalSex === 'male' ? 12.0 : 11.0;
  if (hemoglobin < hbThreshold) {
    score += 1;
    components.push('anemia');
  }

  // Sarcopenia component
  if (muscleProxy < 0.7) {
    score += 2;
    components.push('sarcopenia');
  } else if (muscleProxy < 0.85) {
    score += 1;
    components.push('pre_sarcopenia');
  }

  return {
    is_frail: score >= 3,
    frailty_score: Math.min(10, score),
    components,
  };
}
