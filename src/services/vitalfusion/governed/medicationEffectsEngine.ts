/**
 * Medication Effects Engine
 * Models medication effects across BP, renal, electrolyte, metabolic, and circadian domains
 */

import {
  MedicationInstance,
  MedicationEffect,
  MedicationProfile,
  VitalsFeatures,
  RenalFeatures,
  ElectrolyteFeatures,
  MetabolicFeatures,
  LipidFeatures,
  NeuroCircadianFeatures,
  BiologicalSex,
  Ethnicity,
} from '@/types/governedSyntheticData';
import { ETHNICITY_BASELINES } from './ethnicityBaselines';

/**
 * Medication class definitions with default effects
 */
interface MedicationClassDefinition {
  class: MedicationInstance['class'];
  typical_dosages: number[];
  effects: MedicationEffect[];
  contraindications: string[];
  elderly_sensitivity: number;
}

export const MEDICATION_CLASSES: Record<string, MedicationClassDefinition> = {
  ace_inhibitor: {
    class: 'ace_inhibitor',
    typical_dosages: [5, 10, 20],
    effects: [
      { target_domain: 'bp', target_feature: 'sbp', effect_type: 'additive', effect_magnitude: -12, onset_days: 7, peak_days: 28, variance_modifier: 0.9 },
      { target_domain: 'bp', target_feature: 'dbp', effect_type: 'additive', effect_magnitude: -8, onset_days: 7, peak_days: 28, variance_modifier: 0.9 },
      { target_domain: 'renal', target_feature: 'egfr', effect_type: 'multiplicative', effect_magnitude: 0.97, onset_days: 14, peak_days: 60, variance_modifier: 1.1 },
      { target_domain: 'electrolyte', target_feature: 'potassium', effect_type: 'additive', effect_magnitude: 0.3, onset_days: 7, peak_days: 30, variance_modifier: 1.2 },
    ],
    contraindications: ['bilateral_renal_stenosis', 'hyperkalemia', 'pregnancy'],
    elderly_sensitivity: 1.15,
  },

  arb: {
    class: 'arb',
    typical_dosages: [40, 80, 160],
    effects: [
      { target_domain: 'bp', target_feature: 'sbp', effect_type: 'additive', effect_magnitude: -10, onset_days: 7, peak_days: 28, variance_modifier: 0.9 },
      { target_domain: 'bp', target_feature: 'dbp', effect_type: 'additive', effect_magnitude: -7, onset_days: 7, peak_days: 28, variance_modifier: 0.9 },
      { target_domain: 'renal', target_feature: 'egfr', effect_type: 'multiplicative', effect_magnitude: 0.98, onset_days: 14, peak_days: 60, variance_modifier: 1.05 },
      { target_domain: 'electrolyte', target_feature: 'potassium', effect_type: 'additive', effect_magnitude: 0.25, onset_days: 7, peak_days: 30, variance_modifier: 1.15 },
    ],
    contraindications: ['bilateral_renal_stenosis', 'hyperkalemia', 'pregnancy'],
    elderly_sensitivity: 1.1,
  },

  diuretic: {
    class: 'diuretic',
    typical_dosages: [12.5, 25, 50],
    effects: [
      { target_domain: 'bp', target_feature: 'sbp', effect_type: 'additive', effect_magnitude: -15, onset_days: 3, peak_days: 14, variance_modifier: 1.1 },
      { target_domain: 'bp', target_feature: 'dbp', effect_type: 'additive', effect_magnitude: -8, onset_days: 3, peak_days: 14, variance_modifier: 1.1 },
      { target_domain: 'electrolyte', target_feature: 'sodium', effect_type: 'additive', effect_magnitude: -3, onset_days: 3, peak_days: 14, variance_modifier: 1.3 },
      { target_domain: 'electrolyte', target_feature: 'potassium', effect_type: 'additive', effect_magnitude: -0.5, onset_days: 3, peak_days: 14, variance_modifier: 1.4 },
      { target_domain: 'electrolyte', target_feature: 'magnesium', effect_type: 'additive', effect_magnitude: -0.15, onset_days: 3, peak_days: 14, variance_modifier: 1.3 },
      { target_domain: 'renal', target_feature: 'fluid_balance_proxy', effect_type: 'multiplicative', effect_magnitude: 0.85, onset_days: 1, peak_days: 7, variance_modifier: 1.2 },
      { target_domain: 'metabolic', target_feature: 'fasting_glucose', effect_type: 'additive', effect_magnitude: 5, onset_days: 30, peak_days: 90, variance_modifier: 1.1 },
    ],
    contraindications: ['severe_hypokalemia', 'anuria', 'sulfa_allergy'],
    elderly_sensitivity: 1.3,
  },

  beta_blocker: {
    class: 'beta_blocker',
    typical_dosages: [25, 50, 100],
    effects: [
      { target_domain: 'bp', target_feature: 'sbp', effect_type: 'additive', effect_magnitude: -10, onset_days: 7, peak_days: 28, variance_modifier: 0.85 },
      { target_domain: 'bp', target_feature: 'dbp', effect_type: 'additive', effect_magnitude: -6, onset_days: 7, peak_days: 28, variance_modifier: 0.85 },
      { target_domain: 'bp', target_feature: 'heart_rate', effect_type: 'additive', effect_magnitude: -12, onset_days: 3, peak_days: 14, variance_modifier: 0.8 },
      { target_domain: 'circadian', target_feature: 'hrv_rmssd', effect_type: 'multiplicative', effect_magnitude: 1.15, onset_days: 7, peak_days: 30, variance_modifier: 0.9 },
      { target_domain: 'metabolic', target_feature: 'fasting_glucose', effect_type: 'additive', effect_magnitude: 3, onset_days: 30, peak_days: 90, variance_modifier: 1.05 },
    ],
    contraindications: ['severe_bradycardia', 'heart_block', 'asthma'],
    elderly_sensitivity: 1.2,
  },

  metformin: {
    class: 'metformin',
    typical_dosages: [500, 1000, 2000],
    effects: [
      { target_domain: 'metabolic', target_feature: 'fasting_glucose', effect_type: 'additive', effect_magnitude: -25, onset_days: 7, peak_days: 30, variance_modifier: 0.9 },
      { target_domain: 'metabolic', target_feature: 'hba1c', effect_type: 'additive', effect_magnitude: -1.2, onset_days: 60, peak_days: 120, variance_modifier: 0.85 },
      { target_domain: 'metabolic', target_feature: 'insulin_resistance_proxy', effect_type: 'multiplicative', effect_magnitude: 0.75, onset_days: 30, peak_days: 90, variance_modifier: 0.9 },
      { target_domain: 'lipid', target_feature: 'triglycerides', effect_type: 'multiplicative', effect_magnitude: 0.9, onset_days: 60, peak_days: 180, variance_modifier: 0.95 },
    ],
    contraindications: ['egfr_below_30', 'lactic_acidosis_risk', 'acute_kidney_injury'],
    elderly_sensitivity: 1.1,
  },

  insulin: {
    class: 'insulin',
    typical_dosages: [10, 20, 40],
    effects: [
      { target_domain: 'metabolic', target_feature: 'fasting_glucose', effect_type: 'additive', effect_magnitude: -50, onset_days: 1, peak_days: 7, variance_modifier: 1.3 },
      { target_domain: 'metabolic', target_feature: 'random_glucose', effect_type: 'additive', effect_magnitude: -60, onset_days: 1, peak_days: 7, variance_modifier: 1.4 },
      { target_domain: 'metabolic', target_feature: 'hba1c', effect_type: 'additive', effect_magnitude: -2.0, onset_days: 60, peak_days: 120, variance_modifier: 0.9 },
      { target_domain: 'metabolic', target_feature: 'glycemic_variability_index', effect_type: 'multiplicative', effect_magnitude: 1.2, onset_days: 1, peak_days: 30, variance_modifier: 1.3 },
    ],
    contraindications: ['hypoglycemia_unawareness'],
    elderly_sensitivity: 1.4,
  },

  sulfonylurea: {
    class: 'sulfonylurea',
    typical_dosages: [2.5, 5, 10],
    effects: [
      { target_domain: 'metabolic', target_feature: 'fasting_glucose', effect_type: 'additive', effect_magnitude: -35, onset_days: 3, peak_days: 14, variance_modifier: 1.1 },
      { target_domain: 'metabolic', target_feature: 'hba1c', effect_type: 'additive', effect_magnitude: -1.5, onset_days: 60, peak_days: 120, variance_modifier: 0.9 },
      { target_domain: 'metabolic', target_feature: 'glycemic_variability_index', effect_type: 'multiplicative', effect_magnitude: 1.15, onset_days: 7, peak_days: 30, variance_modifier: 1.2 },
    ],
    contraindications: ['severe_renal_impairment', 'hepatic_impairment'],
    elderly_sensitivity: 1.35,
  },

  statin: {
    class: 'statin',
    typical_dosages: [10, 20, 40],
    effects: [
      { target_domain: 'lipid', target_feature: 'ldl', effect_type: 'multiplicative', effect_magnitude: 0.55, onset_days: 14, peak_days: 60, variance_modifier: 0.85 },
      { target_domain: 'lipid', target_feature: 'total_cholesterol', effect_type: 'multiplicative', effect_magnitude: 0.75, onset_days: 14, peak_days: 60, variance_modifier: 0.9 },
      { target_domain: 'lipid', target_feature: 'triglycerides', effect_type: 'multiplicative', effect_magnitude: 0.85, onset_days: 14, peak_days: 60, variance_modifier: 0.9 },
      { target_domain: 'lipid', target_feature: 'hdl', effect_type: 'multiplicative', effect_magnitude: 1.08, onset_days: 30, peak_days: 90, variance_modifier: 0.95 },
    ],
    contraindications: ['active_liver_disease', 'pregnancy', 'myopathy'],
    elderly_sensitivity: 1.1,
  },
};

/**
 * Calculate medication effect at given day
 */
export function calculateMedicationEffect(
  effect: MedicationEffect,
  currentDay: number,
  startedDay: number,
  dosageFactor: number,
  ethnicitySensitivity: number,
  elderlySensitivity: number
): number {
  const daysOnMedication = currentDay - startedDay;
  
  if (daysOnMedication < 0) return 0;

  // Effect ramp-up curve
  let effectStrength: number;
  if (daysOnMedication < effect.onset_days) {
    // Ramp up phase
    effectStrength = daysOnMedication / effect.onset_days;
  } else if (daysOnMedication < effect.peak_days) {
    // Approaching peak
    const progress = (daysOnMedication - effect.onset_days) / (effect.peak_days - effect.onset_days);
    effectStrength = 0.7 + (0.3 * progress);
  } else {
    // At peak effect
    effectStrength = 1.0;
  }

  // Apply dosage factor (higher dose = stronger effect, with diminishing returns)
  const dosageMultiplier = Math.pow(dosageFactor, 0.7);

  // Apply ethnicity and elderly sensitivity
  const sensitivityMultiplier = ethnicitySensitivity * elderlySensitivity;

  return effect.effect_magnitude * effectStrength * dosageMultiplier * sensitivityMultiplier;
}

/**
 * Apply all medication effects to feature domains
 */
export function applyMedicationEffects(
  medications: MedicationProfile,
  currentDay: number,
  ethnicity: Ethnicity,
  age: number,
  features: {
    vitals?: Partial<VitalsFeatures>;
    renal?: Partial<RenalFeatures>;
    electrolytes?: Partial<ElectrolyteFeatures>;
    metabolic?: Partial<MetabolicFeatures>;
    lipids?: Partial<LipidFeatures>;
    circadian?: Partial<NeuroCircadianFeatures>;
  }
): typeof features {
  const result = JSON.parse(JSON.stringify(features));
  const baseline = ETHNICITY_BASELINES[ethnicity];
  
  const allMedications = [
    ...medications.antihypertensives,
    ...medications.glucose_lowering,
    ...medications.lipid_lowering,
  ];

  for (const med of allMedications) {
    const classDef = MEDICATION_CLASSES[med.class];
    if (!classDef) continue;

    // Get dosage factor (relative to typical middle dose)
    const typicalDose = classDef.typical_dosages[1];
    const dosageFactor = med.dosage / typicalDose;

    // Get ethnicity sensitivity
    const ethnicitySensitivity = baseline.medication_response_coefficients[
      med.class as keyof typeof baseline.medication_response_coefficients
    ] || 1.0;

    // Get elderly sensitivity
    const elderlySensitivity = age >= 80 ? classDef.elderly_sensitivity : 1.0;

    for (const effect of med.effects) {
      const effectValue = calculateMedicationEffect(
        effect,
        currentDay,
        med.started_day,
        dosageFactor,
        ethnicitySensitivity,
        elderlySensitivity
      );

      // Apply effect to appropriate feature domain
      applyEffectToFeature(result, effect, effectValue);
    }
  }

  return result;
}

/**
 * Apply single effect to feature
 */
function applyEffectToFeature(
  features: Record<string, Record<string, number | undefined>>,
  effect: MedicationEffect,
  effectValue: number
): void {
  const domain = features[effect.target_domain];
  if (!domain) return;

  const currentValue = domain[effect.target_feature];
  if (currentValue === undefined) return;

  if (effect.effect_type === 'additive') {
    domain[effect.target_feature] = currentValue + effectValue;
  } else {
    // Multiplicative
    const multiplier = 1 + (effectValue - 1);
    domain[effect.target_feature] = currentValue * multiplier;
  }
}

/**
 * Generate medication profile based on phenotype
 */
export function generateMedicationProfile(
  bpPhenotype: string,
  metabolicState: { diabetic: boolean; dyslipidemic: boolean },
  age: number,
  seed: number
): MedicationProfile {
  const profile: MedicationProfile = {
    antihypertensives: [],
    glucose_lowering: [],
    lipid_lowering: [],
  };

  // Seeded random
  const random = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };

  // Antihypertensives based on BP phenotype
  if (bpPhenotype === 'stage1_hypertension' && random() < 0.4) {
    profile.antihypertensives.push({
      class: random() < 0.5 ? 'ace_inhibitor' : 'arb',
      name: random() < 0.5 ? 'lisinopril' : 'losartan',
      dosage: [5, 10, 20][Math.floor(random() * 3)],
      unit: 'mg',
      started_day: 0,
      effects: [],
    });
  } else if (bpPhenotype === 'stage2_3_hypertension') {
    // Usually 2 medications
    profile.antihypertensives.push({
      class: 'ace_inhibitor',
      name: 'lisinopril',
      dosage: [10, 20][Math.floor(random() * 2)],
      unit: 'mg',
      started_day: 0,
      effects: [],
    });
    if (random() < 0.7) {
      profile.antihypertensives.push({
        class: 'diuretic',
        name: 'hydrochlorothiazide',
        dosage: [12.5, 25][Math.floor(random() * 2)],
        unit: 'mg',
        started_day: 0,
        effects: [],
      });
    }
  } else if (bpPhenotype === 'resistant_hypertension') {
    // 3+ medications
    profile.antihypertensives.push(
      { class: 'ace_inhibitor', name: 'lisinopril', dosage: 20, unit: 'mg', started_day: 0, effects: [] },
      { class: 'diuretic', name: 'chlorthalidone', dosage: 25, unit: 'mg', started_day: 0, effects: [] },
      { class: 'beta_blocker', name: 'metoprolol', dosage: 50, unit: 'mg', started_day: 0, effects: [] }
    );
  }

  // Glucose-lowering medications
  if (metabolicState.diabetic) {
    if (random() < 0.8) {
      profile.glucose_lowering.push({
        class: 'metformin',
        name: 'metformin',
        dosage: [500, 1000, 1500, 2000][Math.floor(random() * 4)],
        unit: 'mg',
        started_day: 0,
        effects: [],
      });
    }
    if (random() < 0.3) {
      profile.glucose_lowering.push({
        class: random() < 0.5 ? 'sulfonylurea' : 'insulin',
        name: random() < 0.5 ? 'glipizide' : 'insulin_glargine',
        dosage: random() < 0.5 ? 5 : 20,
        unit: random() < 0.5 ? 'mg' : 'units',
        started_day: 0,
        effects: [],
      });
    }
  }

  // Lipid-lowering medications
  if (metabolicState.dyslipidemic || (age >= 50 && random() < 0.4)) {
    profile.lipid_lowering.push({
      class: 'statin',
      name: ['atorvastatin', 'rosuvastatin', 'simvastatin'][Math.floor(random() * 3)],
      dosage: [10, 20, 40][Math.floor(random() * 3)],
      unit: 'mg',
      started_day: 0,
      effects: [],
    });
  }

  return profile;
}
