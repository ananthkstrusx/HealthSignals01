/**
 * Ethnicity-Specific Physiological Baselines
 * Independent baselines for each ethnicity with age/sex modifications
 * 
 * References:
 * - ICMR-INDIAB Study (Indian population)
 * - NHANES (US population)
 * - China Kadoorie Biobank
 * - MENA cardiovascular studies
 */

import { 
  Ethnicity, 
  EthnicityBaseline, 
  GovernedAgeBand, 
  BiologicalSex 
} from '@/types/governedSyntheticData';

/**
 * Base physiological profiles by ethnicity
 * These are for healthy middle-aged adults (40-55) as reference
 */
export const ETHNICITY_BASELINES: Record<Ethnicity, EthnicityBaseline> = {
  indian_south_asian: {
    ethnicity: 'indian_south_asian',
    vitals: {
      sbp_base: 124,
      dbp_base: 82,
      hr_base: 74,
      spo2_base: 97,
      rr_base: 16,
      temp_base: 36.8,
    },
    metabolic: {
      fasting_glucose_base: 98,
      hba1c_base: 5.8,
      hemoglobin_male: 14.5,
      hemoglobin_female: 12.8,
    },
    renal: {
      egfr_base: 92,
      creatinine_male: 1.0,
      creatinine_female: 0.85,
    },
    circadian: {
      nocturnal_dip_base: 12,
      sleep_duration_base: 6.8,
    },
    medication_response_coefficients: {
      ace_inhibitor: 0.85,  // Slightly lower response
      arb: 0.90,
      diuretic: 1.05,       // Higher salt sensitivity
      beta_blocker: 0.95,
      statin: 1.0,
    },
    notes: 'Higher CVD risk, lower Hb prevalence, salt-sensitive, higher T2DM prevalence',
  },

  asian_east_asian: {
    ethnicity: 'asian_east_asian',
    vitals: {
      sbp_base: 118,
      dbp_base: 76,
      hr_base: 70,
      spo2_base: 97,
      rr_base: 15,
      temp_base: 36.6,
    },
    metabolic: {
      fasting_glucose_base: 95,
      hba1c_base: 5.6,
      hemoglobin_male: 15.0,
      hemoglobin_female: 13.2,
    },
    renal: {
      egfr_base: 95,
      creatinine_male: 0.95,
      creatinine_female: 0.80,
    },
    circadian: {
      nocturnal_dip_base: 14,
      sleep_duration_base: 7.0,
    },
    medication_response_coefficients: {
      ace_inhibitor: 0.80,  // ACE inhibitor cough more common
      arb: 1.0,
      diuretic: 1.10,       // High salt sensitivity
      beta_blocker: 0.90,
      statin: 1.05,
    },
    notes: 'Salt-sensitive BP, lower BMI typically, higher stroke risk relative to CHD',
  },

  american_caucasian: {
    ethnicity: 'american_caucasian',
    vitals: {
      sbp_base: 120,
      dbp_base: 78,
      hr_base: 72,
      spo2_base: 98,
      rr_base: 14,
      temp_base: 36.7,
    },
    metabolic: {
      fasting_glucose_base: 92,
      hba1c_base: 5.5,
      hemoglobin_male: 15.2,
      hemoglobin_female: 13.5,
    },
    renal: {
      egfr_base: 98,
      creatinine_male: 1.0,
      creatinine_female: 0.85,
    },
    circadian: {
      nocturnal_dip_base: 15,
      sleep_duration_base: 7.2,
    },
    medication_response_coefficients: {
      ace_inhibitor: 1.0,   // Reference population
      arb: 1.0,
      diuretic: 1.0,
      beta_blocker: 1.0,
      statin: 1.0,
    },
    notes: 'Standard reference population for most drug trials',
  },

  middle_eastern_mena: {
    ethnicity: 'middle_eastern_mena',
    vitals: {
      sbp_base: 126,
      dbp_base: 84,
      hr_base: 76,
      spo2_base: 97,
      rr_base: 16,
      temp_base: 36.9,
    },
    metabolic: {
      fasting_glucose_base: 102,
      hba1c_base: 5.9,
      hemoglobin_male: 14.8,
      hemoglobin_female: 13.0,
    },
    renal: {
      egfr_base: 90,
      creatinine_male: 1.05,
      creatinine_female: 0.88,
    },
    circadian: {
      nocturnal_dip_base: 10,
      sleep_duration_base: 6.5,
    },
    medication_response_coefficients: {
      ace_inhibitor: 0.90,
      arb: 0.95,
      diuretic: 1.0,
      beta_blocker: 0.95,
      statin: 0.95,
    },
    notes: 'Higher metabolic syndrome prevalence, lower nocturnal dipping, higher T2DM risk',
  },
};

/**
 * Age-dependent modification factors
 * Applied multiplicatively to base values
 */
interface AgeModification {
  sbp_factor: number;
  dbp_factor: number;
  hr_factor: number;
  egfr_factor: number;
  hrv_factor: number;
  metabolic_factor: number;
  sleep_factor: number;
}

export const AGE_MODIFICATIONS: Record<GovernedAgeBand, AgeModification> = {
  '16-25': {
    sbp_factor: 0.92,
    dbp_factor: 0.90,
    hr_factor: 1.05,
    egfr_factor: 1.15,
    hrv_factor: 1.30,
    metabolic_factor: 0.90,
    sleep_factor: 1.10,
  },
  '26-40': {
    sbp_factor: 0.96,
    dbp_factor: 0.95,
    hr_factor: 1.02,
    egfr_factor: 1.08,
    hrv_factor: 1.15,
    metabolic_factor: 0.95,
    sleep_factor: 1.05,
  },
  '41-55': {
    sbp_factor: 1.0,
    dbp_factor: 1.0,
    hr_factor: 1.0,
    egfr_factor: 1.0,
    hrv_factor: 1.0,
    metabolic_factor: 1.0,
    sleep_factor: 1.0,
  },
  '56-70': {
    sbp_factor: 1.08,
    dbp_factor: 1.02,
    hr_factor: 0.98,
    egfr_factor: 0.85,
    hrv_factor: 0.75,
    metabolic_factor: 1.10,
    sleep_factor: 0.92,
  },
  '71-79': {
    sbp_factor: 1.15,
    dbp_factor: 1.0,
    hr_factor: 0.95,
    egfr_factor: 0.70,
    hrv_factor: 0.55,
    metabolic_factor: 1.18,
    sleep_factor: 0.85,
  },
  '80-95+': {
    // NONLINEAR aging effects for elderly
    sbp_factor: 1.22,
    dbp_factor: 0.98,  // DBP often drops in very elderly
    hr_factor: 0.92,
    egfr_factor: 0.55,  // Accelerated renal decline
    hrv_factor: 0.40,   // Severe autonomic decline
    metabolic_factor: 1.25,
    sleep_factor: 0.75,
  },
};

/**
 * Sex-linked physiological differences
 * Applied to biological sex, not gender identity
 */
interface SexModification {
  sbp_offset: number;
  dbp_offset: number;
  hr_offset: number;
  hemoglobin_factor: number;
  creatinine_factor: number;
  fat_mass_factor: number;
}

export const SEX_MODIFICATIONS: Record<BiologicalSex, SexModification> = {
  male: {
    sbp_offset: 4,
    dbp_offset: 2,
    hr_offset: -2,
    hemoglobin_factor: 1.0,
    creatinine_factor: 1.0,
    fat_mass_factor: 0.85,
  },
  female: {
    sbp_offset: -4,
    dbp_offset: -2,
    hr_offset: 2,
    hemoglobin_factor: 0.88,  // Uses female hemoglobin values
    creatinine_factor: 0.85,
    fat_mass_factor: 1.15,
  },
};

/**
 * Elderly-specific nonlinear effects (80+)
 * These compound on top of age modifications
 */
export interface ElderlyNonlinearEffects {
  renal_acceleration: number;      // eGFR decline accelerates
  autonomic_decline: number;       // HRV reduction
  sarcopenia_factor: number;       // Muscle mass loss effects
  circadian_dampening: number;     // Reduced nocturnal dipping
  polypharmacy_interaction: number; // Medication interactions
}

export const ELDERLY_NONLINEAR_EFFECTS: ElderlyNonlinearEffects = {
  renal_acceleration: 1.5,        // 50% faster decline per year
  autonomic_decline: 0.6,         // 40% further reduction
  sarcopenia_factor: 0.85,        // 15% muscle mass impact
  circadian_dampening: 0.7,       // 30% reduction in dipping
  polypharmacy_interaction: 1.2,  // 20% increased medication effects
};

/**
 * Get adjusted baseline for specific individual
 */
export function getAdjustedBaseline(
  ethnicity: Ethnicity,
  ageBand: GovernedAgeBand,
  biologicalSex: BiologicalSex,
  exactAge: number
): EthnicityBaseline {
  const base = { ...ETHNICITY_BASELINES[ethnicity] };
  const ageMod = AGE_MODIFICATIONS[ageBand];
  const sexMod = SEX_MODIFICATIONS[biologicalSex];

  // Apply age modifications
  base.vitals.sbp_base = Math.round(base.vitals.sbp_base * ageMod.sbp_factor + sexMod.sbp_offset);
  base.vitals.dbp_base = Math.round(base.vitals.dbp_base * ageMod.dbp_factor + sexMod.dbp_offset);
  base.vitals.hr_base = Math.round(base.vitals.hr_base * ageMod.hr_factor + sexMod.hr_offset);

  // Apply renal adjustments
  base.renal.egfr_base = Math.round(base.renal.egfr_base * ageMod.egfr_factor);
  
  // Sex-specific values
  if (biologicalSex === 'female') {
    base.metabolic.hemoglobin_male = base.metabolic.hemoglobin_female;
    base.renal.creatinine_male = base.renal.creatinine_female;
  }

  // Apply elderly nonlinear effects
  if (ageBand === '80-95+') {
    const elderlyYearsOver80 = Math.max(0, exactAge - 80);
    const additionalDecline = elderlyYearsOver80 * 0.02; // 2% per year over 80
    
    base.renal.egfr_base = Math.round(
      base.renal.egfr_base * (1 - additionalDecline * ELDERLY_NONLINEAR_EFFECTS.renal_acceleration)
    );
    
    base.circadian.nocturnal_dip_base = Math.round(
      base.circadian.nocturnal_dip_base * ELDERLY_NONLINEAR_EFFECTS.circadian_dampening
    );
  }

  return base;
}

/**
 * Calculate eGFR using CKD-EPI equation with ethnicity adjustment
 * Note: Using non-race-based 2021 CKD-EPI equation
 */
export function calculateEGFR(
  creatinine: number,
  age: number,
  biologicalSex: BiologicalSex
): number {
  // 2021 CKD-EPI equation (race-free)
  const kappa = biologicalSex === 'female' ? 0.7 : 0.9;
  const alpha = biologicalSex === 'female' ? -0.241 : -0.302;
  const multiplier = biologicalSex === 'female' ? 1.012 : 1.0;

  const creatRatio = creatinine / kappa;
  const minRatio = Math.min(creatRatio, 1);
  const maxRatio = Math.max(creatRatio, 1);

  const egfr = 142 * 
    Math.pow(minRatio, alpha) * 
    Math.pow(maxRatio, -1.200) * 
    Math.pow(0.9938, age) * 
    multiplier;

  return Math.round(egfr);
}

/**
 * Get variance parameters for stability profile
 */
export function getStabilityVariance(
  stabilityProfile: string
): { daily: number; weekly: number; monthly: number } {
  switch (stabilityProfile) {
    case 'stable':
      return { daily: 0.02, weekly: 0.03, monthly: 0.04 };
    case 'slowly_drifting':
      return { daily: 0.03, weekly: 0.05, monthly: 0.08 };
    case 'episodic_instability':
      return { daily: 0.05, weekly: 0.10, monthly: 0.12 };
    case 'highly_volatile':
      return { daily: 0.10, weekly: 0.15, monthly: 0.20 };
    default:
      return { daily: 0.03, weekly: 0.05, monthly: 0.08 };
  }
}
