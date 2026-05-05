/**
 * India-Specific Synthetic Data Generation Types
 * For VitalFusion AI ML Training Pipeline
 * Compliance: CDSCO, FDA De Novo / 510(k)
 */

export type AgeBand = '18-30' | '31-45' | '46-60' | '61-75' | '75+';
export type Gender = 'male' | 'female' | 'other';
export type FitzpatrickType = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';

export type RiskProxy = 
  | 'vascular_stiffness'
  | 'microvascular_impairment'
  | 'low_hb_proxy'
  | 'frailty_signal_loss'
  | 'obesity_motion'
  | 'autonomic_imbalance';

export interface IndiaDemographics {
  age_band: AgeBand;
  age_exact: number;
  gender: Gender;
  skin_proxy: FitzpatrickType;
  region?: 'north' | 'south' | 'east' | 'west' | 'central' | 'northeast';
}

export interface AugmentationEntry {
  type: 'vascular_stiffness' | 'microvascular' | 'low_hb' | 'frailty' | 'motion' | 'autonomic' | 'optical';
  parameters: Record<string, number>;
  timestamp: string;
  applied_order: number;
}

export interface QualityMetrics {
  sqi_score: number;
  hr_peak_shift: number;
  entropy_deviation: number;
  augmentation_count: number;
  snr_estimate: number;
  motion_artifact: number;
  vfsqi_score: number;
  vfsqi_quality: 'low' | 'medium' | 'high';
}

export interface TrainingSampleTargets {
  HR: number;
  RR: number;
  HRV_RMSSD: number;
  HRV_SDNN: number;
  SpO2: number;
  systolic_bp: number;
  diastolic_bp: number;
  hemoglobin: number;
  hba1c: number;
  blood_glucose: number;
  cholesterol: number;
  electrolytes_index: number;
  neuro_risk: number;
}

export interface IndiaTrainingSample {
  id: string;
  rppg_tensor: number[][];
  targets: TrainingSampleTargets;
  demographics: IndiaDemographics;
  risk_proxies: RiskProxy[];
  synthetic: boolean;
  source_sample_id?: string;
  augmentation_log: AugmentationEntry[];
  lineage_id: string;
  quality_metrics: QualityMetrics;
  vfsqi_validated: boolean;
  training_weight: number;
  created_at: string;
  batch_id: string;
}

export interface IndiaPopulationMatrix {
  ageBands: Record<AgeBand, number>;
  gender: Record<Gender, number>;
  fitzpatrick: Record<FitzpatrickType, number>;
}

export interface OutputHeadConditioningMap {
  HR: RiskProxy[];
  RR: RiskProxy[];
  HRV: RiskProxy[];
  SpO2: RiskProxy[];
  BP: RiskProxy[];
  Hb: RiskProxy[];
  HbA1c: RiskProxy[];
  BloodGlucose: RiskProxy[];
  Cholesterol: RiskProxy[];
  ElectrolytesIndex: RiskProxy[];
  NeuroRisk: RiskProxy[];
}

export interface QAGateResults {
  passed: boolean;
  hr_peak_shift_ok: boolean;
  entropy_ok: boolean;
  augmentation_limit_ok: boolean;
  vfsqi_threshold_ok: boolean;
  rejection_reason?: string;
}

export interface GenerationProgress {
  total: number;
  completed: number;
  passed_qa: number;
  rejected: number;
  current_phase: 'sampling' | 'augmentation' | 'validation' | 'export';
  phase_progress: number;
  estimated_time_remaining_seconds: number;
}

export interface AuditTrailEntry {
  id: string;
  sample_id: string;
  action: 'created' | 'augmented' | 'validated' | 'rejected' | 'exported';
  details: Record<string, unknown>;
  timestamp: string;
  compliance_tags: ('cdsco' | 'fda_510k' | 'fda_denovo')[];
}

export interface IndiaDatasetStats {
  total_samples: number;
  passed_qa: number;
  rejected: number;
  by_age_band: Record<AgeBand, number>;
  by_gender: Record<Gender, number>;
  by_fitzpatrick: Record<FitzpatrickType, number>;
  by_risk_proxy: Record<RiskProxy, number>;
  average_vfsqi: number;
  average_training_weight: number;
  qa_rejection_breakdown: {
    hr_peak_shift: number;
    entropy_deviation: number;
    augmentation_limit: number;
    vfsqi_threshold: number;
  };
}
