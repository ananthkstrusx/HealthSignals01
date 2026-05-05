/**
 * Governed Synthetic Data Generation Types
 * Super-user-only synthetic data and ML training system for VitalFusion AI
 * HIPAA, PDPA (Malaysia), CDSCO (India), FDA aligned
 */

// ==================== AGE & DEMOGRAPHICS ====================

/** Age bands - strict exclusion below age 16 */
export type GovernedAgeBand = '16-25' | '26-40' | '41-55' | '56-70' | '71-79' | '80-95+';

/** Ethnicities with independent physiological baselines */
export type Ethnicity = 
  | 'indian_south_asian' 
  | 'asian_east_asian' 
  | 'american_caucasian' 
  | 'middle_eastern_mena';

/** Biological sex - linked to physiology */
export type BiologicalSex = 'male' | 'female';

/** Gender identity - separate from biological sex */
export type GenderIdentity = 'male' | 'female' | 'non_binary' | 'other' | 'prefer_not_to_say';

// ==================== STABILITY PROFILES ====================

/** Longitudinal stability profile */
export type StabilityProfile = 
  | 'stable'              // Low variance, consistent trajectories
  | 'slowly_drifting'     // Gradual trends over months
  | 'episodic_instability' // Sudden events followed by recovery
  | 'highly_volatile';    // Large day-to-day swings

/** Stability profile distribution (must sum to 1.0) */
export const STABILITY_DISTRIBUTION: Record<StabilityProfile, number> = {
  stable: 0.40,
  slowly_drifting: 0.30,
  episodic_instability: 0.20,
  highly_volatile: 0.10,
};

// ==================== BLOOD PRESSURE PHENOTYPES ====================

/** Blood pressure phenotypes - mandatory oversampling */
export type BPPhenotype = 
  | 'normotensive'
  | 'stage1_hypertension'
  | 'stage2_3_hypertension'
  | 'resistant_hypertension'
  | 'chronic_hypotension'
  | 'orthostatic_hypotension'
  | 'nocturnal_non_dipper'
  | 'reverse_dipper';

/** BP phenotype distribution for oversampling */
export const BP_PHENOTYPE_DISTRIBUTION: Record<BPPhenotype, number> = {
  normotensive: 0.30,
  stage1_hypertension: 0.20,
  stage2_3_hypertension: 0.15,
  resistant_hypertension: 0.08,
  chronic_hypotension: 0.07,
  orthostatic_hypotension: 0.08,
  nocturnal_non_dipper: 0.07,
  reverse_dipper: 0.05,
};

// ==================== FEATURE DOMAINS ====================

/** Vitals features - hourly resolution */
export interface VitalsFeatures {
  sbp: number;
  dbp: number;
  heart_rate: number;
  hrv_rmssd: number;
  hrv_lf_hf: number;
  respiratory_rate: number;
  spo2: number;
  core_temperature: number;
}

/** Metabolic & glycemic markers - weekly/monthly resolution */
export interface MetabolicFeatures {
  fasting_glucose: number;
  random_glucose: number;
  hba1c: number;
  hemoglobin: number;
  insulin_resistance_proxy: number;
  glycemic_variability_index: number;
}

/** Lipid profile - monthly resolution */
export interface LipidFeatures {
  total_cholesterol: number;
  ldl: number;
  hdl: number;
  triglycerides: number;
  atherogenic_index: number;
}

/** Electrolyte features - weekly/monthly resolution */
export interface ElectrolyteFeatures {
  sodium: number;
  potassium: number;
  chloride: number;
  bicarbonate: number;
  calcium: number;
  magnesium: number;
  phosphate: number;
}

/** Renal parameters - monthly resolution */
export interface RenalFeatures {
  serum_creatinine: number;
  egfr: number;
  bun: number;
  urine_acr: number;
  fluid_balance_proxy: number;
}

/** Neuro & circadian features - daily aggregates */
export interface NeuroCircadianFeatures {
  sleep_duration: number;
  sleep_efficiency: number;
  chronotype: 'morning' | 'evening' | 'intermediate';
  bp_dipping_percent: number;
  cortisol_rhythm_proxy: number;
  autonomic_tone: number;
  fatigue_index: number;
  cognitive_load_proxy: number;
}

// ==================== MEDICATION MODELING ====================

/** Medication effect on feature domain */
export interface MedicationEffect {
  target_domain: 'bp' | 'renal' | 'electrolyte' | 'metabolic' | 'circadian' | 'lipid';
  target_feature: string;
  effect_type: 'multiplicative' | 'additive';
  effect_magnitude: number;
  onset_days: number;
  peak_days: number;
  variance_modifier: number;
}

/** Individual medication instance */
export interface MedicationInstance {
  class: 'antihypertensive' | 'diuretic' | 'ace_inhibitor' | 'arb' | 'beta_blocker' | 
         'insulin' | 'metformin' | 'sulfonylurea' | 'statin';
  name: string;
  dosage: number;
  unit: string;
  started_day: number;
  ended_day?: number;
  effects: MedicationEffect[];
}

/** Complete medication profile */
export interface MedicationProfile {
  antihypertensives: MedicationInstance[];
  glucose_lowering: MedicationInstance[];
  lipid_lowering: MedicationInstance[];
}

// ==================== ETHNICITY BASELINES ====================

/** Ethnicity-specific physiological baseline */
export interface EthnicityBaseline {
  ethnicity: Ethnicity;
  vitals: {
    sbp_base: number;
    dbp_base: number;
    hr_base: number;
    spo2_base: number;
    rr_base: number;
    temp_base: number;
  };
  metabolic: {
    fasting_glucose_base: number;
    hba1c_base: number;
    hemoglobin_male: number;
    hemoglobin_female: number;
  };
  renal: {
    egfr_base: number;
    creatinine_male: number;
    creatinine_female: number;
  };
  circadian: {
    nocturnal_dip_base: number;
    sleep_duration_base: number;
  };
  medication_response_coefficients: {
    ace_inhibitor: number;
    arb: number;
    diuretic: number;
    beta_blocker: number;
    statin: number;
  };
  notes: string;
}

// ==================== LONGITUDINAL DATA ====================

/** Single longitudinal timepoint */
export interface LongitudinalTimepoint {
  day: number;
  hour: number;
  position: 'supine' | 'standing' | 'seated';
  vitals: Partial<VitalsFeatures>;
  metabolic?: Partial<MetabolicFeatures>;
  lipids?: Partial<LipidFeatures>;
  electrolytes?: Partial<ElectrolyteFeatures>;
  renal?: Partial<RenalFeatures>;
  neuro_circadian?: Partial<NeuroCircadianFeatures>;
  is_missing: boolean;
  missing_reason?: 'random' | 'correlated' | 'sensor_failure' | 'dropout';
  quality_score?: number;
}

// ==================== VALIDATION ====================

/** Individual validation gate result */
export interface ValidationGateResult {
  gate_name: string;
  passed: boolean;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

/** Complete physiological validation result */
export interface PhysiologicalValidationResult {
  overall_passed: boolean;
  gates: ValidationGateResult[];
  coherence_score: number;
  regeneration_attempts: number;
  validated_at: string;
}

// ==================== SYNTHETIC INDIVIDUAL ====================

/** Complete synthetic individual record */
export interface GovernedSyntheticIndividual {
  id: string;
  demographics: {
    age: number;
    age_band: GovernedAgeBand;
    biological_sex: BiologicalSex;
    gender_identity: GenderIdentity;
    ethnicity: Ethnicity;
  };
  stability_profile: StabilityProfile;
  bp_phenotype: BPPhenotype;
  baseline_physiology: EthnicityBaseline;
  medications: MedicationProfile;
  timeline: LongitudinalTimepoint[];
  timeline_months: number;
  lineage_id: string;
  generation_seed: number;
  created_at: string;
  validated: boolean;
  validation_results: PhysiologicalValidationResult;
}

// ==================== TRAINING CONFIGURATION ====================

/** Stratification configuration for train/val/test split */
export interface StratificationConfig {
  by_age_band: boolean;
  by_ethnicity: boolean;
  by_biological_sex: boolean;
  by_bp_phenotype: boolean;
  by_stability_profile: boolean;
  by_metabolic_state: boolean;
}

/** Fairness constraints - enforced during training */
export interface FairnessConstraints {
  sensitivity_variance_max: number;  // ±3%
  specificity_variance_max: number;  // ±3%
  calibration_drift_max: number;     // 0.05
  min_subgroup_samples: number;
}

/** Complete training configuration */
export interface GovernedTrainingConfig {
  run_id: string;
  initiated_by: string;
  initiated_at: string;
  approved_by: string | null;
  approved_at: string | null;
  status: 'pending_approval' | 'approved' | 'running' | 'completed' | 'failed' | 'rejected';
  parameters: {
    population_size: number;
    time_horizon_months: number;
    elderly_minimum_percent: number;
    bp_phenotype_distribution: Record<BPPhenotype, number>;
    ethnicity_distribution: Record<Ethnicity, number>;
    stratification: StratificationConfig;
    fairness_constraints: FairnessConstraints;
  };
  seed: number;
  version: string;
  notes: string;
}

// ==================== METABOLIC PHENOTYPES ====================

/** Metabolic phenotype classification for diabetes sub-cohort */
export type MetabolicPhenotypeTag = 
  | 'normoglycemic'
  | 'prediabetes'
  | 't2dm_controlled'
  | 't2dm_poorly_controlled'
  | 'metabolic_syndrome_no_diabetes';

/** Diabetes control level */
export type DiabetesControlLevelTag = 'none' | 'well_controlled' | 'moderately_controlled' | 'poorly_controlled';

/** Metabolic sub-cohort configuration */
export interface MetabolicSubcohortConfig {
  min_proportion: number;           // 25% minimum
  min_age_55_plus: number;          // 40% of sub-cohort
  min_age_70_plus: number;          // 20% of sub-cohort
  phenotype_distribution: {
    prediabetes: number;            // 30%
    t2dm_controlled: number;        // 35%
    t2dm_poorly_controlled: number; // 25%
    metabolic_syndrome_no_diabetes: number; // 10%
  };
}

/** Extended individual with metabolic state */
export interface MetabolicStateExtension {
  metabolic_phenotype: MetabolicPhenotypeTag;
  diabetes_control_level: DiabetesControlLevelTag;
  in_metabolic_subcohort: boolean;
  baseline_hba1c: number;
  baseline_fasting_glucose: number;
  baseline_insulin_resistance: number;
  central_obesity_proxy: number;
  metabolic_risk_score: number;
  cardiovascular_risk_modifier: number;
  renal_risk_modifier: number;
  years_since_diagnosis: number;
  progression_trajectory: 'stable' | 'improving' | 'worsening';
  medication_adherence: number;
}

// ==================== TRAINING TARGETS ====================

/** ML prediction targets */
export type TrainingTarget = 
  | 'bp_instability'
  | 'electrolyte_imbalance_risk'
  | 'renal_deterioration_risk'
  | 'glycemic_instability'
  | 'metabolic_risk'
  | 'circadian_dysregulation'
  | 'autonomic_dysregulation';

// ==================== AUDIT & GOVERNANCE ====================

/** Audit log entry */
export interface GovernedAuditEntry {
  id: string;
  timestamp: string;
  action: 'config_created' | 'run_initiated' | 'run_approved' | 'run_rejected' | 
          'generation_started' | 'generation_completed' | 'validation_gate_failed' |
          'training_started' | 'training_completed' | 'model_promoted' | 'model_rejected' |
          'export_requested' | 'export_completed';
  user_id: string;
  user_email: string;
  run_id: string;
  details: Record<string, unknown>;
  ip_address?: string;
}

/** Subgroup performance metrics */
export interface SubgroupPerformance {
  subgroup_key: string;
  subgroup_value: string;
  sample_count: number;
  sensitivity: number;
  specificity: number;
  auc: number;
  calibration_error: number;
  positive_rate: number;
}

/** Fairness analysis report */
export interface FairnessReport {
  run_id: string;
  generated_at: string;
  overall_metrics: {
    sensitivity: number;
    specificity: number;
    auc: number;
    calibration_error: number;
  };
  subgroup_metrics: SubgroupPerformance[];
  fairness_violations: {
    constraint: string;
    subgroup: string;
    actual_value: number;
    threshold: number;
    passed: boolean;
  }[];
  overall_passed: boolean;
  recommendation: 'promote' | 'reject' | 'review_required';
}

/** Causal graph node */
export interface CausalGraphNode {
  id: string;
  feature: string;
  domain: string;
  parents: string[];
  children: string[];
  causal_strength: Record<string, number>;
}

/** Complete causal graph */
export interface CausalGraph {
  nodes: CausalGraphNode[];
  edges: { from: string; to: string; strength: number; mechanism: string }[];
  version: string;
  validated: boolean;
}

// ==================== GENERATION STATUS ====================

/** Generation run status */
export interface GenerationRunStatus {
  run_id: string;
  status: 'queued' | 'sampling' | 'augmenting' | 'validating' | 'completed' | 'failed';
  progress_percent: number;
  individuals_generated: number;
  individuals_rejected: number;
  rejection_by_gate: Record<string, number>;
  started_at: string;
  estimated_completion: string | null;
  error_message?: string;
}

// ==================== EXPORT FORMATS ====================

/** Supported export formats */
export type ExportFormat = 'csv' | 'parquet' | 'json';

/** Export configuration */
export interface ExportConfig {
  format: ExportFormat;
  include_features: string[];
  include_metadata: boolean;
  include_causal_graph: boolean;
  include_lineage: boolean;
  compression: boolean;
}

// ==================== CONSTANTS ====================

/** Minimum population size */
export const MIN_POPULATION_SIZE = 120000;

/** Minimum elderly percentage */
export const MIN_ELDERLY_PERCENT = 7;

/** Minimum timeline months */
export const MIN_TIMELINE_MONTHS = 24;

/** Extended timeline for elderly (80+) */
export const ELDERLY_TIMELINE_MONTHS = 30;

/** Age band definitions */
export const AGE_BAND_RANGES: Record<GovernedAgeBand, [number, number]> = {
  '16-25': [16, 25],
  '26-40': [26, 40],
  '41-55': [41, 55],
  '56-70': [56, 70],
  '71-79': [71, 79],
  '80-95+': [80, 95],
};

/** Default fairness constraints */
export const DEFAULT_FAIRNESS_CONSTRAINTS: FairnessConstraints = {
  sensitivity_variance_max: 0.03,  // ±3%
  specificity_variance_max: 0.03,  // ±3%
  calibration_drift_max: 0.05,
  min_subgroup_samples: 100,
};
