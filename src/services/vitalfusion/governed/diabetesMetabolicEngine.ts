/**
 * Diabetes & Metabolic Syndrome Sub-Cohort Engine
 * Super-user-only synthetic data generation for metabolic phenotypes
 * 
 * Generates an oversampled sub-cohort (25-30% of population) with:
 * - Prediabetes, T2DM (controlled/poorly controlled), Metabolic Syndrome
 * - Ethnicity-specific insulin resistance modifiers
 * - Longitudinal progression and medication effects
 * - Interaction effects with BP, renal, and cardiovascular domains
 */

import {
  Ethnicity,
  BiologicalSex,
  GovernedAgeBand,
  StabilityProfile,
  BPPhenotype,
  MetabolicFeatures,
  LipidFeatures,
  RenalFeatures,
  VitalsFeatures,
} from '@/types/governedSyntheticData';

// ==================== METABOLIC PHENOTYPE TYPES ====================

/** Metabolic phenotype classification */
export type MetabolicPhenotype = 
  | 'normoglycemic'
  | 'prediabetes'
  | 't2dm_controlled'
  | 't2dm_poorly_controlled'
  | 'metabolic_syndrome_no_diabetes';

/** Diabetes control level */
export type DiabetesControlLevel = 'none' | 'well_controlled' | 'moderately_controlled' | 'poorly_controlled';

/** Metabolic sub-cohort distribution (must sum to 1.0 within sub-cohort) */
export const METABOLIC_PHENOTYPE_DISTRIBUTION: Record<MetabolicPhenotype, number> = {
  normoglycemic: 0,           // Not in sub-cohort
  prediabetes: 0.30,          // 30%
  t2dm_controlled: 0.35,      // 35%
  t2dm_poorly_controlled: 0.25, // 25%
  metabolic_syndrome_no_diabetes: 0.10, // 10%
};

/** Sub-cohort size constraints */
export const METABOLIC_SUBCOHORT_CONFIG = {
  min_proportion: 0.25,           // 25% of total population minimum
  recommended_proportion: 0.25,   // 25% recommended (30,000 for 120k population)
  min_age_55_plus: 0.40,          // 40% must be age ≥55
  min_age_70_plus: 0.20,          // 20% must be age ≥70
};

// ==================== DIAGNOSTIC DEFINITIONS ====================

/** Diagnostic criteria for metabolic phenotypes (synthetic, physiology-based) */
export interface MetabolicDiagnosticCriteria {
  hba1c_range: [number, number];
  fasting_glucose_range: [number, number]; // mg/dL
  glycemic_variability: 'low' | 'moderate' | 'high';
  insulin_resistance_proxy_range: [number, number];
  requires_dyslipidemia?: boolean;
  requires_central_obesity?: boolean;
  requires_bp_elevation?: boolean;
}

export const METABOLIC_DIAGNOSTIC_CRITERIA: Record<MetabolicPhenotype, MetabolicDiagnosticCriteria> = {
  normoglycemic: {
    hba1c_range: [4.0, 5.6],
    fasting_glucose_range: [70, 99],
    glycemic_variability: 'low',
    insulin_resistance_proxy_range: [0, 0.5],
  },
  prediabetes: {
    hba1c_range: [5.7, 6.4],
    fasting_glucose_range: [100, 125],
    glycemic_variability: 'moderate',
    insulin_resistance_proxy_range: [0.5, 0.75],
  },
  t2dm_controlled: {
    hba1c_range: [6.5, 7.5],
    fasting_glucose_range: [100, 140],
    glycemic_variability: 'moderate',
    insulin_resistance_proxy_range: [0.6, 0.85],
  },
  t2dm_poorly_controlled: {
    hba1c_range: [8.0, 14.0],
    fasting_glucose_range: [150, 300],
    glycemic_variability: 'high',
    insulin_resistance_proxy_range: [0.8, 1.0],
  },
  metabolic_syndrome_no_diabetes: {
    hba1c_range: [5.0, 6.4],
    fasting_glucose_range: [90, 125],
    glycemic_variability: 'moderate',
    insulin_resistance_proxy_range: [0.6, 0.9],
    requires_dyslipidemia: true,
    requires_central_obesity: true,
    requires_bp_elevation: true,
  },
};

// ==================== ETHNICITY MODIFIERS ====================

/** 
 * Ethnicity-specific insulin resistance propensity modifiers
 * Indian and MENA populations have higher baseline insulin resistance
 */
export const ETHNICITY_INSULIN_RESISTANCE_MODIFIERS: Record<Ethnicity, number> = {
  indian_south_asian: 1.35,       // 35% higher baseline IR
  middle_eastern_mena: 1.25,      // 25% higher baseline IR
  asian_east_asian: 1.05,         // Slightly higher
  american_caucasian: 1.0,        // Reference population
};

/** Ethnicity-specific HbA1c calibration offsets */
export const ETHNICITY_HBA1C_OFFSETS: Record<Ethnicity, number> = {
  indian_south_asian: 0.2,        // Tend to run slightly higher
  middle_eastern_mena: 0.15,
  asian_east_asian: 0.0,
  american_caucasian: 0.0,
};

/** Ethnicity-specific metabolic syndrome prevalence multipliers */
export const ETHNICITY_METABOLIC_SYNDROME_PREVALENCE: Record<Ethnicity, number> = {
  indian_south_asian: 1.4,
  middle_eastern_mena: 1.3,
  asian_east_asian: 1.1,
  american_caucasian: 1.0,
};

// ==================== METABOLIC STATE ====================

/** Complete metabolic state for a synthetic individual */
export interface SyntheticMetabolicState {
  metabolic_phenotype: MetabolicPhenotype;
  diabetes_control_level: DiabetesControlLevel;
  in_metabolic_subcohort: boolean;
  
  // Baseline values
  baseline_hba1c: number;
  baseline_fasting_glucose: number;
  baseline_insulin_resistance: number;
  central_obesity_proxy: number;
  
  // Risk modifiers
  metabolic_risk_score: number;
  cardiovascular_risk_modifier: number;
  renal_risk_modifier: number;
  
  // Progression state
  years_since_diagnosis: number;
  progression_trajectory: 'stable' | 'improving' | 'worsening';
  medication_adherence: number; // 0-1
  
  // CIRCADIAN PROFILE (for training dataset)
  circadian_profile: {
    sleep_onset_hours: number;       // 0-24 (e.g., 22.5 = 10:30 PM)
    sleep_duration_hours: number;    // Typical 5-9 hours
    sleep_regularity: number;        // 0-1 (1 = perfect regularity)
    social_jet_lag_hours: number;    // Weekend shift (0-4 hours)
    chronotype: 'morning' | 'intermediate' | 'evening';
    circadian_rai_score: number;     // Rhythm Alignment Index 0-100
    wake_time_hours: number;         // 0-24
    phase_stability: number;         // 0-1
  };
  
  // Output tags
  tags: {
    metabolic_state: string;
    diabetes_control_level: string;
    insulin_resistance_proxy: number;
    metabolic_risk_score: number;
    circadian_rai: number;           // Added for training
    sleep_duration: number;          // Added for training
  };
}

// ==================== GENERATION ENGINE ====================

/**
 * Generate metabolic phenotype based on demographics and constraints
 */
export function generateMetabolicPhenotype(
  age: number,
  ethnicity: Ethnicity,
  ageBand: GovernedAgeBand,
  bpPhenotype: BPPhenotype,
  inMetabolicSubcohort: boolean,
  seed: number
): MetabolicPhenotype {
  const random = seededRandom(seed);
  
  if (!inMetabolicSubcohort) {
    return 'normoglycemic';
  }
  
  // Weighted selection based on age and ethnicity
  let weights = { ...METABOLIC_PHENOTYPE_DISTRIBUTION };
  
  // Elderly are more likely to have T2DM
  if (age >= 70) {
    weights.t2dm_controlled *= 1.3;
    weights.t2dm_poorly_controlled *= 1.2;
    weights.prediabetes *= 0.8;
  } else if (age >= 55) {
    weights.t2dm_controlled *= 1.15;
    weights.prediabetes *= 1.1;
  }
  
  // Ethnicity influences
  const ethnicityPrevalence = ETHNICITY_METABOLIC_SYNDROME_PREVALENCE[ethnicity];
  weights.metabolic_syndrome_no_diabetes *= ethnicityPrevalence;
  weights.t2dm_poorly_controlled *= ETHNICITY_INSULIN_RESISTANCE_MODIFIERS[ethnicity] > 1.2 ? 1.15 : 1.0;
  
  // BP phenotype influences
  if (bpPhenotype === 'stage2_3_hypertension' || bpPhenotype === 'resistant_hypertension') {
    weights.metabolic_syndrome_no_diabetes *= 1.5;
    weights.t2dm_poorly_controlled *= 1.2;
  }
  
  // Normalize weights
  const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);
  const normalizedWeights = Object.fromEntries(
    Object.entries(weights).map(([k, v]) => [k, v / totalWeight])
  ) as Record<MetabolicPhenotype, number>;
  
  // Select phenotype
  let cumulative = 0;
  const r = random();
  for (const [phenotype, weight] of Object.entries(normalizedWeights)) {
    cumulative += weight;
    if (r <= cumulative) {
      return phenotype as MetabolicPhenotype;
    }
  }
  
  return 'prediabetes'; // Default fallback
}

/**
 * Generate complete metabolic state for a synthetic individual
 */
export function generateMetabolicState(
  age: number,
  ethnicity: Ethnicity,
  biologicalSex: BiologicalSex,
  ageBand: GovernedAgeBand,
  bpPhenotype: BPPhenotype,
  stabilityProfile: StabilityProfile,
  inMetabolicSubcohort: boolean,
  seed: number
): SyntheticMetabolicState {
  const random = seededRandom(seed);
  
  const phenotype = generateMetabolicPhenotype(
    age, ethnicity, ageBand, bpPhenotype, inMetabolicSubcohort, seed
  );
  
  const criteria = METABOLIC_DIAGNOSTIC_CRITERIA[phenotype];
  const ethnicityIRMod = ETHNICITY_INSULIN_RESISTANCE_MODIFIERS[ethnicity];
  const ethnicityHba1cOffset = ETHNICITY_HBA1C_OFFSETS[ethnicity];
  
  // Generate baseline values within diagnostic ranges
  const baselineHba1c = randomInRange(
    criteria.hba1c_range[0] + ethnicityHba1cOffset,
    criteria.hba1c_range[1] + ethnicityHba1cOffset,
    random
  );
  
  const baselineFastingGlucose = randomInRange(
    criteria.fasting_glucose_range[0],
    criteria.fasting_glucose_range[1],
    random
  );
  
  const baselineInsulinResistance = randomInRange(
    criteria.insulin_resistance_proxy_range[0] * ethnicityIRMod,
    Math.min(1.0, criteria.insulin_resistance_proxy_range[1] * ethnicityIRMod),
    random
  );
  
  // Central obesity proxy (higher in metabolic syndrome)
  let centralObesityProxy = random() * 0.5;
  if (phenotype === 'metabolic_syndrome_no_diabetes') {
    centralObesityProxy = 0.6 + random() * 0.4;
  } else if (phenotype === 't2dm_poorly_controlled') {
    centralObesityProxy = 0.4 + random() * 0.4;
  }
  
  // Calculate risk modifiers
  const metabolicRiskScore = calculateMetabolicRiskScore(
    phenotype, baselineHba1c, baselineInsulinResistance, age, ethnicity
  );
  
  const cvRiskModifier = calculateCVRiskModifier(phenotype, bpPhenotype, baselineHba1c, age);
  const renalRiskModifier = calculateRenalRiskModifier(phenotype, baselineHba1c, bpPhenotype, age);
  
  // Progression trajectory based on stability profile
  let progressionTrajectory: 'stable' | 'improving' | 'worsening';
  if (stabilityProfile === 'stable' || stabilityProfile === 'slowly_drifting') {
    progressionTrajectory = random() < 0.7 ? 'stable' : (random() < 0.5 ? 'improving' : 'worsening');
  } else {
    progressionTrajectory = random() < 0.4 ? 'stable' : (random() < 0.4 ? 'improving' : 'worsening');
  }
  
  // Years since diagnosis (for diabetic phenotypes)
  let yearsSinceDiagnosis = 0;
  if (phenotype === 't2dm_controlled' || phenotype === 't2dm_poorly_controlled') {
    yearsSinceDiagnosis = Math.floor(random() * Math.min(20, age - 30));
  }
  
  // Medication adherence
  const medicationAdherence = phenotype === 't2dm_poorly_controlled' 
    ? 0.4 + random() * 0.4  // 40-80%
    : 0.7 + random() * 0.3; // 70-100%
  
  // Diabetes control level
  let diabetesControlLevel: DiabetesControlLevel = 'none';
  if (phenotype === 't2dm_controlled') {
    diabetesControlLevel = 'well_controlled';
  } else if (phenotype === 't2dm_poorly_controlled') {
    diabetesControlLevel = 'poorly_controlled';
  } else if (phenotype === 'prediabetes') {
    diabetesControlLevel = 'none'; // Not diabetic yet
  }
  
  // Generate circadian profile based on phenotype
  const circadianProfile = generateCircadianProfile(phenotype, age, random);
  
  return {
    metabolic_phenotype: phenotype,
    diabetes_control_level: diabetesControlLevel,
    in_metabolic_subcohort: inMetabolicSubcohort,
    baseline_hba1c: baselineHba1c,
    baseline_fasting_glucose: baselineFastingGlucose,
    baseline_insulin_resistance: baselineInsulinResistance,
    central_obesity_proxy: centralObesityProxy,
    metabolic_risk_score: metabolicRiskScore,
    cardiovascular_risk_modifier: cvRiskModifier,
    renal_risk_modifier: renalRiskModifier,
    years_since_diagnosis: yearsSinceDiagnosis,
    progression_trajectory: progressionTrajectory,
    medication_adherence: medicationAdherence,
    circadian_profile: circadianProfile,
    tags: {
      metabolic_state: phenotype,
      diabetes_control_level: diabetesControlLevel,
      insulin_resistance_proxy: baselineInsulinResistance,
      metabolic_risk_score: metabolicRiskScore,
      circadian_rai: circadianProfile.circadian_rai_score,
      sleep_duration: circadianProfile.sleep_duration_hours,
    },
  };
}

// ==================== CIRCADIAN PROFILE GENERATION ====================

/**
 * Generate circadian profile based on metabolic phenotype
 * Population-level patterns that vary by health status
 */
function generateCircadianProfile(
  phenotype: MetabolicPhenotype,
  age: number,
  random: () => number
): SyntheticMetabolicState['circadian_profile'] {
  // Base values (population norms)
  let sleepOnset = 22.5;     // 10:30 PM
  let sleepDuration = 7.0;   // 7 hours
  let regularity = 0.75;     // Good regularity
  let socialJetLag = 1.0;    // 1 hour weekend shift
  
  // Age adjustments (population-level)
  if (age >= 65) {
    sleepOnset -= 1.5;        // Earlier bedtime
    sleepDuration -= 0.8;     // Shorter sleep
    regularity += 0.1;        // More regular
    socialJetLag -= 0.5;      // Less jet lag
  } else if (age < 30) {
    sleepOnset += 1.0;        // Later bedtime
    sleepDuration += 0.3;
    regularity -= 0.15;       // Less regular
    socialJetLag += 0.8;      // More jet lag
  }
  
  // Phenotype adjustments (metabolic health impacts sleep)
  switch (phenotype) {
    case 't2dm_poorly_controlled':
      sleepDuration -= 0.8;   // Sleep disruption
      regularity -= 0.2;      // Fragmented
      socialJetLag += 0.5;
      break;
    case 't2dm_controlled':
      sleepDuration -= 0.3;
      regularity -= 0.1;
      break;
    case 'metabolic_syndrome_no_diabetes':
      sleepDuration -= 0.5;
      regularity -= 0.15;
      socialJetLag += 0.3;
      break;
    case 'prediabetes':
      sleepDuration -= 0.2;
      regularity -= 0.05;
      break;
  }
  
  // Add individual variation
  sleepOnset += (random() - 0.5) * 2;        // ±1 hour
  sleepDuration += (random() - 0.5) * 1.5;   // ±0.75 hours
  regularity += (random() - 0.5) * 0.2;      // ±0.1
  socialJetLag += (random() - 0.5) * 1;      // ±0.5 hours
  
  // Clamp values
  sleepOnset = Math.max(20, Math.min(26, sleepOnset)) % 24;
  sleepDuration = Math.max(4.5, Math.min(9.5, sleepDuration));
  regularity = Math.max(0.3, Math.min(0.95, regularity));
  socialJetLag = Math.max(0, Math.min(4, socialJetLag));
  
  const wakeTime = (sleepOnset + sleepDuration) % 24;
  const phaseStability = regularity * 0.9 + random() * 0.1;
  
  // Chronotype based on sleep onset
  let chronotype: 'morning' | 'intermediate' | 'evening';
  if (sleepOnset < 22) {
    chronotype = 'morning';
  } else if (sleepOnset > 23.5) {
    chronotype = 'evening';
  } else {
    chronotype = 'intermediate';
  }
  
  // Calculate Rhythm Alignment Index (RAI)
  // Higher is better: good sleep duration, high regularity, low jet lag
  const durationScore = Math.min(1, sleepDuration / 7.5) * 35;       // Max 35
  const regularityScore = regularity * 35;                            // Max 35
  const jetLagScore = Math.max(0, 1 - socialJetLag / 3) * 30;        // Max 30
  const circadianRaiScore = Math.round(durationScore + regularityScore + jetLagScore);
  
  return {
    sleep_onset_hours: Number(sleepOnset.toFixed(1)),
    sleep_duration_hours: Number(sleepDuration.toFixed(1)),
    sleep_regularity: Number(regularity.toFixed(2)),
    social_jet_lag_hours: Number(socialJetLag.toFixed(1)),
    chronotype,
    circadian_rai_score: Math.max(0, Math.min(100, circadianRaiScore)),
    wake_time_hours: Number(wakeTime.toFixed(1)),
    phase_stability: Number(phaseStability.toFixed(2)),
  };
}

// ==================== LONGITUDINAL PROGRESSION ====================

/** Progression rules for metabolic states */
export interface MetabolicProgressionRules {
  can_progress_to: MetabolicPhenotype[];
  progression_probability_per_year: number;
  can_remit_to: MetabolicPhenotype[];
  remission_probability_per_year: number;
}

export const METABOLIC_PROGRESSION_RULES: Record<MetabolicPhenotype, MetabolicProgressionRules> = {
  normoglycemic: {
    can_progress_to: ['prediabetes'],
    progression_probability_per_year: 0.02, // 2% per year
    can_remit_to: [],
    remission_probability_per_year: 0,
  },
  prediabetes: {
    can_progress_to: ['t2dm_controlled', 'metabolic_syndrome_no_diabetes'],
    progression_probability_per_year: 0.05, // 5% per year
    can_remit_to: ['normoglycemic'],
    remission_probability_per_year: 0.03, // With lifestyle changes
  },
  t2dm_controlled: {
    can_progress_to: ['t2dm_poorly_controlled'],
    progression_probability_per_year: 0.08,
    can_remit_to: ['prediabetes'], // Rare with intensive intervention
    remission_probability_per_year: 0.01,
  },
  t2dm_poorly_controlled: {
    can_progress_to: [],
    progression_probability_per_year: 0,
    can_remit_to: ['t2dm_controlled'],
    remission_probability_per_year: 0.15, // With medication/adherence improvement
  },
  metabolic_syndrome_no_diabetes: {
    can_progress_to: ['prediabetes', 't2dm_controlled'],
    progression_probability_per_year: 0.06,
    can_remit_to: ['normoglycemic'],
    remission_probability_per_year: 0.02,
  },
};

/**
 * Simulate metabolic progression over time
 */
export function simulateMetabolicProgression(
  currentState: SyntheticMetabolicState,
  timeMonths: number,
  medicationAdherence: number,
  lifestyleModifier: number, // 0-1, higher = healthier lifestyle
  seed: number
): SyntheticMetabolicState {
  const random = seededRandom(seed);
  const rules = METABOLIC_PROGRESSION_RULES[currentState.metabolic_phenotype];
  
  const years = timeMonths / 12;
  let newState = { ...currentState };
  
  // Check for progression
  const progressionProbability = rules.progression_probability_per_year * years * (1 - medicationAdherence * 0.5);
  if (rules.can_progress_to.length > 0 && random() < progressionProbability) {
    newState.metabolic_phenotype = rules.can_progress_to[Math.floor(random() * rules.can_progress_to.length)];
    newState.progression_trajectory = 'worsening';
    
    // Update criteria-based values
    const newCriteria = METABOLIC_DIAGNOSTIC_CRITERIA[newState.metabolic_phenotype];
    newState.baseline_hba1c = (newState.baseline_hba1c + newCriteria.hba1c_range[0]) / 2;
  }
  
  // Check for remission
  const remissionProbability = rules.remission_probability_per_year * years * medicationAdherence * lifestyleModifier;
  if (rules.can_remit_to.length > 0 && random() < remissionProbability) {
    newState.metabolic_phenotype = rules.can_remit_to[Math.floor(random() * rules.can_remit_to.length)];
    newState.progression_trajectory = 'improving';
    
    const newCriteria = METABOLIC_DIAGNOSTIC_CRITERIA[newState.metabolic_phenotype];
    newState.baseline_hba1c = (newState.baseline_hba1c + newCriteria.hba1c_range[1]) / 2;
  }
  
  return newState;
}

// ==================== INTERACTION EFFECTS ====================

/**
 * Calculate interaction effects for diabetes + hypertension
 */
export function calculateDiabetesHypertensionInteraction(
  metabolicState: SyntheticMetabolicState,
  bpPhenotype: BPPhenotype
): {
  renal_decline_acceleration: number;
  cv_risk_multiplier: number;
  aki_risk: number;
  orthostatic_instability: number;
} {
  const isDiabetic = metabolicState.metabolic_phenotype.startsWith('t2dm');
  const isPoorlyControlled = metabolicState.diabetes_control_level === 'poorly_controlled';
  
  const isHypertensive = ['stage1_hypertension', 'stage2_3_hypertension', 'resistant_hypertension'].includes(bpPhenotype);
  const isHypotensive = ['chronic_hypotension', 'orthostatic_hypotension'].includes(bpPhenotype);
  
  let renalDeclineAcceleration = 1.0;
  let cvRiskMultiplier = 1.0;
  let akiRisk = 0;
  let orthostaticInstability = 0;
  
  // Diabetes + hypertension accelerates renal decline and CV risk
  if (isDiabetic && isHypertensive) {
    renalDeclineAcceleration = isPoorlyControlled ? 2.5 : 1.8;
    cvRiskMultiplier = isPoorlyControlled ? 3.0 : 2.2;
  }
  
  // Diabetes + hypotension increases AKI risk and orthostatic instability
  if (isDiabetic && isHypotensive) {
    akiRisk = isPoorlyControlled ? 0.4 : 0.25;
    orthostaticInstability = isPoorlyControlled ? 0.6 : 0.4;
    
    // Autonomic neuropathy in poorly controlled diabetes
    if (isPoorlyControlled) {
      orthostaticInstability *= 1.5;
    }
  }
  
  return {
    renal_decline_acceleration: renalDeclineAcceleration,
    cv_risk_multiplier: cvRiskMultiplier,
    aki_risk: akiRisk,
    orthostatic_instability: orthostaticInstability,
  };
}

/**
 * Apply metabolic effects to features at a timepoint
 */
export function applyMetabolicEffects(
  metabolicState: SyntheticMetabolicState,
  day: number,
  baselineFeatures: {
    vitals: Partial<VitalsFeatures>;
    metabolic: Partial<MetabolicFeatures>;
    lipids: Partial<LipidFeatures>;
    renal: Partial<RenalFeatures>;
  },
  seed: number
): typeof baselineFeatures {
  const random = seededRandom(seed + day);
  const result = JSON.parse(JSON.stringify(baselineFeatures));
  
  const phenotype = metabolicState.metabolic_phenotype;
  const criteria = METABOLIC_DIAGNOSTIC_CRITERIA[phenotype];
  
  // Apply HbA1c (reflects 2-3 month glucose average)
  result.metabolic.hba1c = metabolicState.baseline_hba1c + (random() - 0.5) * 0.3;
  
  // Apply fasting glucose with daily variability
  const glucoseVariability = criteria.glycemic_variability === 'high' ? 30 : 
                             criteria.glycemic_variability === 'moderate' ? 15 : 8;
  result.metabolic.fasting_glucose = metabolicState.baseline_fasting_glucose + 
    (random() - 0.5) * glucoseVariability;
  
  // Random glucose (higher variability)
  result.metabolic.random_glucose = result.metabolic.fasting_glucose * (1 + random() * 0.4);
  
  // Insulin resistance proxy
  result.metabolic.insulin_resistance_proxy = metabolicState.baseline_insulin_resistance +
    (random() - 0.5) * 0.1;
  
  // Glycemic variability index
  const gvi = criteria.glycemic_variability === 'high' ? 0.7 + random() * 0.3 :
              criteria.glycemic_variability === 'moderate' ? 0.4 + random() * 0.3 : 
              0.1 + random() * 0.3;
  result.metabolic.glycemic_variability_index = gvi;
  
  // Lipid effects for metabolic syndrome and poorly controlled diabetes
  if (phenotype === 'metabolic_syndrome_no_diabetes' || phenotype === 't2dm_poorly_controlled') {
    // Higher triglycerides, lower HDL
    result.lipids.triglycerides = (result.lipids.triglycerides || 150) * (1.2 + random() * 0.3);
    result.lipids.hdl = (result.lipids.hdl || 50) * (0.7 + random() * 0.2);
    
    // Calculate atherogenic index
    const tg = result.lipids.triglycerides || 150;
    const hdl = result.lipids.hdl || 45;
    result.lipids.atherogenic_index = Math.log10(tg / hdl);
  }
  
  // BP variability effects
  if (phenotype === 't2dm_poorly_controlled') {
    // Increased BP variability due to endothelial dysfunction
    const bpVariability = 5 + random() * 10;
    result.vitals.sbp = (result.vitals.sbp || 120) + (random() - 0.5) * bpVariability * 2;
    result.vitals.dbp = (result.vitals.dbp || 80) + (random() - 0.5) * bpVariability;
  }
  
  // Renal stress in poorly controlled diabetes
  if (metabolicState.diabetes_control_level === 'poorly_controlled') {
    // Elevated urine ACR
    result.renal.urine_acr = (result.renal.urine_acr || 20) * (1.5 + random() * 1.0);
    
    // Gradual eGFR decline
    const yearFraction = day / 365;
    const egfrDeclineRate = metabolicState.years_since_diagnosis > 10 ? 3.5 : 2.0;
    result.renal.egfr = (result.renal.egfr || 90) - (yearFraction * egfrDeclineRate);
  }
  
  return result;
}

// ==================== MEDICATION ADHERENCE EFFECTS ====================

/**
 * Calculate medication adherence effects on metabolic trajectories
 */
export function calculateAdherenceEffects(
  adherence: number, // 0-1
  currentHba1c: number,
  medications: { metformin: boolean; insulin: boolean; sulfonylurea: boolean }
): {
  hba1c_trajectory: number;
  glycemic_variability_modifier: number;
  weight_proxy_change: number;
  renal_stress_modifier: number;
  hypoglycemia_risk: number;
} {
  // Base effects
  let hba1cTrajectory = 0; // Change per month
  let gvModifier = 1.0;
  let weightChange = 0;
  let renalStress = 1.0;
  let hypoglycemiaRisk = 0;
  
  // Poor adherence leads to rising HbA1c
  if (adherence < 0.5) {
    hba1cTrajectory = 0.1 * (1 - adherence); // Up to 0.1% per month
    gvModifier = 1.3;
    renalStress = 1.2;
  } else if (adherence > 0.8) {
    // Good adherence with medications leads to control
    if (medications.metformin) {
      hba1cTrajectory = -0.05; // Gradual improvement
    }
    if (medications.insulin) {
      hba1cTrajectory -= 0.08;
      hypoglycemiaRisk = 0.15 * adherence; // Higher adherence = more insulin = more hypo risk
      weightChange = 0.02; // Weight gain with insulin
    }
    if (medications.sulfonylurea) {
      hba1cTrajectory -= 0.06;
      hypoglycemiaRisk += 0.1 * adherence;
    }
  }
  
  return {
    hba1c_trajectory: hba1cTrajectory,
    glycemic_variability_modifier: gvModifier,
    weight_proxy_change: weightChange,
    renal_stress_modifier: renalStress,
    hypoglycemia_risk: hypoglycemiaRisk,
  };
}

// ==================== HELPER FUNCTIONS ====================

function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
}

function randomInRange(min: number, max: number, random: () => number): number {
  return min + random() * (max - min);
}

function calculateMetabolicRiskScore(
  phenotype: MetabolicPhenotype,
  hba1c: number,
  insulinResistance: number,
  age: number,
  ethnicity: Ethnicity
): number {
  let score = 0;
  
  // Phenotype base scores
  const phenotypeScores: Record<MetabolicPhenotype, number> = {
    normoglycemic: 0.1,
    prediabetes: 0.35,
    t2dm_controlled: 0.55,
    t2dm_poorly_controlled: 0.85,
    metabolic_syndrome_no_diabetes: 0.45,
  };
  score = phenotypeScores[phenotype];
  
  // HbA1c contribution
  if (hba1c > 10) score += 0.15;
  else if (hba1c > 8) score += 0.08;
  else if (hba1c > 7) score += 0.03;
  
  // Insulin resistance contribution
  score += insulinResistance * 0.15;
  
  // Age contribution
  if (age >= 70) score += 0.1;
  else if (age >= 55) score += 0.05;
  
  // Ethnicity contribution
  if (ethnicity === 'indian_south_asian') score += 0.05;
  else if (ethnicity === 'middle_eastern_mena') score += 0.03;
  
  return Math.min(1.0, score);
}

function calculateCVRiskModifier(
  phenotype: MetabolicPhenotype,
  bpPhenotype: BPPhenotype,
  hba1c: number,
  age: number
): number {
  let modifier = 1.0;
  
  if (phenotype === 't2dm_poorly_controlled') modifier *= 2.5;
  else if (phenotype === 't2dm_controlled') modifier *= 1.8;
  else if (phenotype === 'metabolic_syndrome_no_diabetes') modifier *= 1.6;
  else if (phenotype === 'prediabetes') modifier *= 1.3;
  
  if (bpPhenotype === 'stage2_3_hypertension') modifier *= 1.8;
  else if (bpPhenotype === 'resistant_hypertension') modifier *= 2.2;
  
  if (age >= 70) modifier *= 1.3;
  
  return modifier;
}

function calculateRenalRiskModifier(
  phenotype: MetabolicPhenotype,
  hba1c: number,
  bpPhenotype: BPPhenotype,
  age: number
): number {
  let modifier = 1.0;
  
  if (phenotype === 't2dm_poorly_controlled') {
    modifier *= 2.0 + (hba1c - 8) * 0.2; // Higher HbA1c = more renal risk
  } else if (phenotype === 't2dm_controlled') {
    modifier *= 1.5;
  }
  
  if (bpPhenotype === 'stage2_3_hypertension' || bpPhenotype === 'resistant_hypertension') {
    modifier *= 1.5;
  }
  
  if (age >= 70) modifier *= 1.4;
  
  return modifier;
}

// ==================== VALIDATION EXPORTS ====================

export { METABOLIC_DIAGNOSTIC_CRITERIA as MetabolicCriteria };
