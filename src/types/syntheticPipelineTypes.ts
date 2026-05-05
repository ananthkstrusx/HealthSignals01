/**
 * AcuVital One - Synthetic Pipeline Types
 * End-to-End ML Training Pipeline Schema v1.2
 * 
 * Governance: Super User access only, no real patient data
 */

// ============= DEMOGRAPHIC TYPES =============

export type SyntheticRegion = 'US' | 'India' | 'SE_Asia' | 'Middle_East' | 'Israel' | 'Mixed';

export type FitzpatrickType = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';

export type BiologicalSex = 'male' | 'female';

export type AgeBand = '18-24' | '25-34' | '35-44' | '45-54' | '55-64' | '65-74' | '75+';

export type BMICategory = 'underweight' | 'normal' | 'overweight' | 'obese_i' | 'obese_ii_plus';

export type Chronotype = 'lark' | 'neutral' | 'owl';

export type SleepState = 'awake' | 'light' | 'deep' | 'rem';

// ============= REGION DISTRIBUTION =============

export const REGION_DISTRIBUTION: Record<SyntheticRegion, number> = {
  US: 0.28,
  India: 0.30,
  SE_Asia: 0.15,
  Middle_East: 0.12,
  Israel: 0.05,
  Mixed: 0.10,
} as const;

export const BMI_DISTRIBUTION: Record<BMICategory, number> = {
  underweight: 0.06,
  normal: 0.34,
  overweight: 0.32,
  obese_i: 0.18,
  obese_ii_plus: 0.10,
} as const;

export const CHRONOTYPE_DISTRIBUTION: Record<Chronotype, number> = {
  lark: 0.30,
  neutral: 0.45,
  owl: 0.25,
} as const;

// ============= CLINICAL CONDITIONS =============

export type ClinicalCondition = 
  | 'hypertension'
  | 'pre_hypertension'
  | 'type2_diabetes'
  | 'prediabetes'
  | 'metabolic_syndrome'
  | 'ckd'
  | 'copd'
  | 'bradycardia'
  | 'tachycardia'
  | 'atrial_fibrillation'
  | 'hypoglycemia'
  | 'dyslipidemia'
  | 'anemia'
  | 'heart_failure';

export const CONDITION_PREVALENCE: Record<ClinicalCondition, number> = {
  hypertension: 0.28,
  pre_hypertension: 0.18,
  type2_diabetes: 0.14,
  prediabetes: 0.16,
  metabolic_syndrome: 0.22,
  ckd: 0.10,
  copd: 0.08,
  bradycardia: 0.04,
  tachycardia: 0.04,
  atrial_fibrillation: 0.03,
  hypoglycemia: 0.05,
  dyslipidemia: 0.20,
  anemia: 0.12,
  heart_failure: 0.03,
} as const;

// ============= DISEASE NOISE PROFILES =============

/**
 * Per-condition perturbation targets across all signal domains.
 * Used by DiseaseSpecificPerturbationService for physiological noise injection.
 */
export interface DiseaseNoiseProfile {
  condition: ClinicalCondition;
  ecg: { hrShiftMin: number; hrShiftMax: number; rrIrregularity: number };
  hrv: { sdnnScale: number; rmssdScale: number };
  bp: { sbpShiftMin: number; sbpShiftMax: number; dbpShiftMin: number; dbpShiftMax: number; stiffnessScale: number };
  rppg: { spo2Min: number; spo2Max: number; amplitudeScale: number; sqiPenalty: number };
  respiratory: { rrShiftMin: number; rrShiftMax: number; irregularity: number };
  circadian: { amplitudeScale: number; dipperProbability: number; disruptionLevel: number };
  neuro: { stressScale: number; tremorScale: number };
  physiotrace: { trajectoryBias: 'stable' | 'declining' | 'erratic' | 'acute_dip' | 'slow_drift' | 'stable_low' };
}

export const DISEASE_NOISE_PROFILES: Record<ClinicalCondition, DiseaseNoiseProfile> = {
  hypertension: {
    condition: 'hypertension',
    ecg: { hrShiftMin: 5, hrShiftMax: 15, rrIrregularity: 0 },
    hrv: { sdnnScale: 0.75, rmssdScale: 1.0 },
    bp: { sbpShiftMin: 20, sbpShiftMax: 60, dbpShiftMin: 10, dbpShiftMax: 30, stiffnessScale: 1.4 },
    rppg: { spo2Min: 95, spo2Max: 99, amplitudeScale: 0.85, sqiPenalty: 0 },
    respiratory: { rrShiftMin: 0, rrShiftMax: 2, irregularity: 0 },
    circadian: { amplitudeScale: 1.3, dipperProbability: 0.70, disruptionLevel: 0.2 },
    neuro: { stressScale: 1.3, tremorScale: 0 },
    physiotrace: { trajectoryBias: 'declining' },
  },
  pre_hypertension: {
    condition: 'pre_hypertension',
    ecg: { hrShiftMin: 2, hrShiftMax: 8, rrIrregularity: 0 },
    hrv: { sdnnScale: 0.9, rmssdScale: 1.0 },
    bp: { sbpShiftMin: 10, sbpShiftMax: 30, dbpShiftMin: 5, dbpShiftMax: 15, stiffnessScale: 1.15 },
    rppg: { spo2Min: 96, spo2Max: 99, amplitudeScale: 0.92, sqiPenalty: 0 },
    respiratory: { rrShiftMin: 0, rrShiftMax: 1, irregularity: 0 },
    circadian: { amplitudeScale: 1.1, dipperProbability: 0.85, disruptionLevel: 0.1 },
    neuro: { stressScale: 1.1, tremorScale: 0 },
    physiotrace: { trajectoryBias: 'slow_drift' },
  },
  type2_diabetes: {
    condition: 'type2_diabetes',
    ecg: { hrShiftMin: 3, hrShiftMax: 8, rrIrregularity: 0 },
    hrv: { sdnnScale: 0.8, rmssdScale: 0.7 },
    bp: { sbpShiftMin: 5, sbpShiftMax: 15, dbpShiftMin: 0, dbpShiftMax: 10, stiffnessScale: 1.25 },
    rppg: { spo2Min: 95, spo2Max: 98, amplitudeScale: 0.9, sqiPenalty: 0.02 },
    respiratory: { rrShiftMin: 0, rrShiftMax: 1, irregularity: 0 },
    circadian: { amplitudeScale: 0.8, dipperProbability: 0.75, disruptionLevel: 0.25 },
    neuro: { stressScale: 1.2, tremorScale: 0 },
    physiotrace: { trajectoryBias: 'declining' },
  },
  prediabetes: {
    condition: 'prediabetes',
    ecg: { hrShiftMin: 1, hrShiftMax: 5, rrIrregularity: 0 },
    hrv: { sdnnScale: 0.92, rmssdScale: 0.85 },
    bp: { sbpShiftMin: 2, sbpShiftMax: 10, dbpShiftMin: 0, dbpShiftMax: 5, stiffnessScale: 1.1 },
    rppg: { spo2Min: 96, spo2Max: 99, amplitudeScale: 0.95, sqiPenalty: 0 },
    respiratory: { rrShiftMin: 0, rrShiftMax: 0, irregularity: 0 },
    circadian: { amplitudeScale: 0.9, dipperProbability: 0.85, disruptionLevel: 0.1 },
    neuro: { stressScale: 1.05, tremorScale: 0 },
    physiotrace: { trajectoryBias: 'slow_drift' },
  },
  metabolic_syndrome: {
    condition: 'metabolic_syndrome',
    ecg: { hrShiftMin: 3, hrShiftMax: 10, rrIrregularity: 0 },
    hrv: { sdnnScale: 0.8, rmssdScale: 0.8 },
    bp: { sbpShiftMin: 10, sbpShiftMax: 25, dbpShiftMin: 5, dbpShiftMax: 15, stiffnessScale: 1.3 },
    rppg: { spo2Min: 95, spo2Max: 98, amplitudeScale: 0.88, sqiPenalty: 0.02 },
    respiratory: { rrShiftMin: 0, rrShiftMax: 2, irregularity: 0 },
    circadian: { amplitudeScale: 0.85, dipperProbability: 0.75, disruptionLevel: 0.2 },
    neuro: { stressScale: 1.2, tremorScale: 0 },
    physiotrace: { trajectoryBias: 'declining' },
  },
  ckd: {
    condition: 'ckd',
    ecg: { hrShiftMin: 5, hrShiftMax: 10, rrIrregularity: 0.05 },
    hrv: { sdnnScale: 0.7, rmssdScale: 0.75 },
    bp: { sbpShiftMin: 15, sbpShiftMax: 40, dbpShiftMin: 5, dbpShiftMax: 20, stiffnessScale: 1.5 },
    rppg: { spo2Min: 93, spo2Max: 96, amplitudeScale: 0.82, sqiPenalty: 0.05 },
    respiratory: { rrShiftMin: 2, rrShiftMax: 8, irregularity: 0.05 },
    circadian: { amplitudeScale: 0.6, dipperProbability: 0.50, disruptionLevel: 0.4 },
    neuro: { stressScale: 1.3, tremorScale: 0.1 },
    physiotrace: { trajectoryBias: 'declining' },
  },
  copd: {
    condition: 'copd',
    ecg: { hrShiftMin: 10, hrShiftMax: 20, rrIrregularity: 0.05 },
    hrv: { sdnnScale: 0.65, rmssdScale: 0.7 },
    bp: { sbpShiftMin: 0, sbpShiftMax: 5, dbpShiftMin: 0, dbpShiftMax: 5, stiffnessScale: 1.0 },
    rppg: { spo2Min: 88, spo2Max: 94, amplitudeScale: 0.75, sqiPenalty: 0.1 },
    respiratory: { rrShiftMin: 6, rrShiftMax: 14, irregularity: 0.15 },
    circadian: { amplitudeScale: 0.5, dipperProbability: 0.60, disruptionLevel: 0.5 },
    neuro: { stressScale: 1.0, tremorScale: 0 },
    physiotrace: { trajectoryBias: 'declining' },
  },
  bradycardia: {
    condition: 'bradycardia',
    ecg: { hrShiftMin: -30, hrShiftMax: -12, rrIrregularity: 0 },
    hrv: { sdnnScale: 1.3, rmssdScale: 1.2 },
    bp: { sbpShiftMin: -10, sbpShiftMax: 0, dbpShiftMin: -5, dbpShiftMax: 0, stiffnessScale: 0.9 },
    rppg: { spo2Min: 96, spo2Max: 99, amplitudeScale: 1.15, sqiPenalty: 0 },
    respiratory: { rrShiftMin: 0, rrShiftMax: 0, irregularity: 0 },
    circadian: { amplitudeScale: 1.4, dipperProbability: 0.90, disruptionLevel: 0 },
    neuro: { stressScale: 0.8, tremorScale: 0 },
    physiotrace: { trajectoryBias: 'stable_low' },
  },
  tachycardia: {
    condition: 'tachycardia',
    ecg: { hrShiftMin: 30, hrShiftMax: 80, rrIrregularity: 0 },
    hrv: { sdnnScale: 0.5, rmssdScale: 0.5 },
    bp: { sbpShiftMin: 10, sbpShiftMax: 30, dbpShiftMin: 5, dbpShiftMax: 15, stiffnessScale: 1.2 },
    rppg: { spo2Min: 94, spo2Max: 98, amplitudeScale: 0.7, sqiPenalty: 0.05 },
    respiratory: { rrShiftMin: 2, rrShiftMax: 6, irregularity: 0.05 },
    circadian: { amplitudeScale: 0.6, dipperProbability: 0.55, disruptionLevel: 0.3 },
    neuro: { stressScale: 1.5, tremorScale: 0 },
    physiotrace: { trajectoryBias: 'declining' },
  },
  atrial_fibrillation: {
    condition: 'atrial_fibrillation',
    ecg: { hrShiftMin: 10, hrShiftMax: 40, rrIrregularity: 0.4 },
    hrv: { sdnnScale: 2.0, rmssdScale: 2.0 },
    bp: { sbpShiftMin: -15, sbpShiftMax: 15, dbpShiftMin: -10, dbpShiftMax: 10, stiffnessScale: 1.1 },
    rppg: { spo2Min: 93, spo2Max: 97, amplitudeScale: 0.65, sqiPenalty: 0.15 },
    respiratory: { rrShiftMin: 0, rrShiftMax: 2, irregularity: 0.1 },
    circadian: { amplitudeScale: 0.4, dipperProbability: 0.40, disruptionLevel: 0.6 },
    neuro: { stressScale: 1.1, tremorScale: 0 },
    physiotrace: { trajectoryBias: 'erratic' },
  },
  hypoglycemia: {
    condition: 'hypoglycemia',
    ecg: { hrShiftMin: 10, hrShiftMax: 20, rrIrregularity: 0.05 },
    hrv: { sdnnScale: 0.7, rmssdScale: 0.6 },
    bp: { sbpShiftMin: -15, sbpShiftMax: -5, dbpShiftMin: -5, dbpShiftMax: 0, stiffnessScale: 0.95 },
    rppg: { spo2Min: 95, spo2Max: 99, amplitudeScale: 0.85, sqiPenalty: 0.08 },
    respiratory: { rrShiftMin: 2, rrShiftMax: 6, irregularity: 0.05 },
    circadian: { amplitudeScale: 0.7, dipperProbability: 0.65, disruptionLevel: 0.35 },
    neuro: { stressScale: 1.4, tremorScale: 0.3 },
    physiotrace: { trajectoryBias: 'acute_dip' },
  },
  dyslipidemia: {
    condition: 'dyslipidemia',
    ecg: { hrShiftMin: 0, hrShiftMax: 3, rrIrregularity: 0 },
    hrv: { sdnnScale: 0.92, rmssdScale: 0.95 },
    bp: { sbpShiftMin: 5, sbpShiftMax: 10, dbpShiftMin: 2, dbpShiftMax: 5, stiffnessScale: 1.15 },
    rppg: { spo2Min: 96, spo2Max: 99, amplitudeScale: 0.95, sqiPenalty: 0 },
    respiratory: { rrShiftMin: 0, rrShiftMax: 0, irregularity: 0 },
    circadian: { amplitudeScale: 1.0, dipperProbability: 0.85, disruptionLevel: 0.05 },
    neuro: { stressScale: 1.05, tremorScale: 0 },
    physiotrace: { trajectoryBias: 'slow_drift' },
  },
  anemia: {
    condition: 'anemia',
    ecg: { hrShiftMin: 10, hrShiftMax: 20, rrIrregularity: 0 },
    hrv: { sdnnScale: 0.9, rmssdScale: 0.95 },
    bp: { sbpShiftMin: -5, sbpShiftMax: 5, dbpShiftMin: -5, dbpShiftMax: 0, stiffnessScale: 0.9 },
    rppg: { spo2Min: 90, spo2Max: 95, amplitudeScale: 0.6, sqiPenalty: 0.08 },
    respiratory: { rrShiftMin: 2, rrShiftMax: 6, irregularity: 0 },
    circadian: { amplitudeScale: 0.9, dipperProbability: 0.80, disruptionLevel: 0.1 },
    neuro: { stressScale: 1.0, tremorScale: 0 },
    physiotrace: { trajectoryBias: 'declining' },
  },
  heart_failure: {
    condition: 'heart_failure',
    ecg: { hrShiftMin: 8, hrShiftMax: 20, rrIrregularity: 0.1 },
    hrv: { sdnnScale: 0.4, rmssdScale: 0.45 },
    bp: { sbpShiftMin: -20, sbpShiftMax: -5, dbpShiftMin: -5, dbpShiftMax: 5, stiffnessScale: 1.3 },
    rppg: { spo2Min: 88, spo2Max: 93, amplitudeScale: 0.55, sqiPenalty: 0.12 },
    respiratory: { rrShiftMin: 4, rrShiftMax: 12, irregularity: 0.15 },
    circadian: { amplitudeScale: 0.4, dipperProbability: 0.40, disruptionLevel: 0.6 },
    neuro: { stressScale: 1.2, tremorScale: 0.05 },
    physiotrace: { trajectoryBias: 'declining' },
  },
} as const;

// ============= ECG & RHYTHM =============

export type RhythmType = 
  | 'nsr'           // Normal Sinus Rhythm
  | 'brady'         // Bradycardia
  | 'tachy'         // Tachycardia
  | 'pac'           // Premature Atrial Contraction
  | 'pvc'           // Premature Ventricular Contraction
  | 'afib'          // Atrial Fibrillation
  | 'flutter'       // Atrial Flutter
  | 'svt'           // Supraventricular Tachycardia
  | 'ventricular_ectopy';

export const RHYTHM_DISTRIBUTION: Record<RhythmType, number> = {
  nsr: 0.82,
  brady: 0.04,
  tachy: 0.04,
  pac: 0.02,
  pvc: 0.02,
  afib: 0.03,
  flutter: 0.01,
  svt: 0.01,
  ventricular_ectopy: 0.01,
} as const;

// ============= VASCULAR COMPLIANCE (PROMPT 2: MANDATORY PHENOTYPE SCHEMA) =============

export type VascularComplianceLevel = 'low' | 'medium' | 'high';

// ============= SYNTHETIC INDIVIDUAL =============

export interface SyntheticIndividual {
  id: string; // UUID only
  seed: number;
  
  // Demographics
  region: SyntheticRegion;
  ageBand: AgeBand;
  ageExact: number;
  sex: BiologicalSex;
  fitzpatrick: FitzpatrickType;
  ethnicity?: string; // For audit only, never used in inference
  
  // Body Composition
  heightCm: number;
  weightKg: number;
  bmi: number;
  bmiCategory: BMICategory;
  bodyFatPercent: number;
  
  // Facial Geometry Proxies
  facialAdiposity: {
    jawRatio: number;
    cheekFullness: number;
    facialFatIndex: number;
  };
  
  // Skin Properties
  melaninIndex: number;
  facialHair: boolean;
  makeup: boolean;
  
  // Clinical Conditions
  conditions: ClinicalCondition[];
  
  // Vascular Compliance - EXPLICIT PHENOTYPE LABEL (Prompt 2)
  // Must be: explicit, non-null, persisted, available to downstream validation
  // Physiologically coupled to age, BMI, and conditions (Prompt 4)
  vascularCompliance: VascularComplianceLevel;
  
  // Circadian
  chronotype: Chronotype;
  
  createdAt: string;
  batchId: string;
}

// ============= ECG GROUND TRUTH =============

export interface ECGGroundTruth {
  individualId: string;
  latentOnly: true; // Never exposed to inference
  
  // RR Intervals (ms)
  rrIntervals: number[];
  
  // ECG Morphology
  qtInterval: number;
  qtcInterval: number;
  prInterval: number;
  qrsDuration: number;
  
  // Rhythm
  baselineRhythm: RhythmType;
  arrhythmiaEpisodes: ArrhythmiaEpisode[];
  
  // Quality
  signalQuality: number;
  noiseLevel: number;
}

export interface ArrhythmiaEpisode {
  type: RhythmType;
  startIndex: number;
  endIndex: number;
  durationMs: number;
  confidence: number;
}

// ============= ECG-DERIVED LABELS (GOLD STANDARD) =============

export interface ECGDerivedLabels {
  individualId: string;
  ecgId: string;
  
  // Heart Rate Variants
  instantHR: number;
  restingHR: number;
  rollingHR: number;
  
  // HRV Metrics
  sdnn: number;
  rmssd: number;
  pnn50: number;
  lfHfRatio: number;
  
  // Validation
  isValidRestingHR: boolean; // 48-95 bpm
}

// ============= HEMODYNAMICS & BP =============

import type { 
  HemodynamicState, 
  HemodynamicStateFlags, 
  StructuralFunctionalBP,
  VascularDominantEpisode,
} from '@/types/hemodynamicsTypes';

export interface BPVascularData {
  individualId: string;
  
  // Blood Pressure
  systolicBP: number;
  diastolicBP: number;
  pulsePressure: number;
  mapPressure: number; // Mean Arterial Pressure
  
  // Structural vs Functional split (per spec Part I, Section 2B)
  structuralBP?: StructuralFunctionalBP;
  
  // Physiological state labels
  hemodynamicState?: HemodynamicState;
  stateFlags?: HemodynamicStateFlags;
  
  // Vascular-dominant episodes (MANDATORY for 25% of HTN samples)
  vascularDominantEpisodes?: VascularDominantEpisode[];
  
  // Vascular Compliance
  vascularCompliance: number;
  vascularStiffnessIndex: number;
  
  // Condition Modifiers
  ageModifier: number;
  diabetesModifier: number;
  obesityModifier: number;
  
  // rPPG Correlation
  rppgAmplitudeCorrelation: number;
  
  // Validation
  isValidPulsePressure: boolean; // 30-70 mmHg
  sbpGreaterThanDbp: boolean;
}

// ============= rPPG SYNTHESIS =============

export interface RPPGSynthesisOutput {
  individualId: string;
  ecgId: string;
  
  // Signal Data
  rgbSignal: {
    red: number[];
    green: number[];
    blue: number[];
  };
  
  // Region-Specific
  cheekSignal: number[];
  foreheadSignal: number[];
  
  // Vascular Delay
  vascularDelayMs: number;
  
  // Noise Injection
  fitzpatrickNoise: number;
  melaninNoise: number;
  facialHairNoise: number;
  makeupNoise: number;
  
  // Quality
  snr: number;
  sqi: number;
  
  // Validation
  hrAccuracyIndependentOfSkinTone: boolean;
}

// ============= VIDEO DOMAIN =============

export interface VideoDomainMetadata {
  individualId: string;
  rppgId: string;
  
  // Camera Settings
  fps: 24 | 30 | 60;
  lux: number; // 50-1200
  colorTemperatureK: number; // 2700-6500
  
  // Motion Artifacts
  blinkArtifact: number;
  swayArtifact: number;
  speechArtifact: number;
  totalMotionScore: number;
  
  // Signal Recoverability
  signalRecoverable: boolean;
  recoverySNRThreshold: number;
}

// ============= CIRCADIAN TIME SERIES =============

export interface CircadianTimeSeries {
  individualId: string;
  durationHours: 24 | 48 | 72;
  
  chronotype: Chronotype;
  
  // Time Series Data
  timestamps: number[];
  hrValues: number[];
  sbpValues: number[];
  dbpValues: number[];
  hrvValues: number[];
  arrhythmiaLikelihood: number[];
  
  // Sleep States
  sleepStates: SleepState[];
  
  // Circadian Features
  morningBPSurge: boolean;
  nocturnalHRDip: boolean;
  circadianAmplitude: number;
  
  // Circadian BP modulation (per spec Part I, Section 2D)
  bpCircadianAmplitude?: number;  // ±5-10 mmHg
  hrCircadianAmplitude?: number;  // ±3-6 bpm
  phaseShiftHours?: number;       // ±3 hours
  
  // Non-dipper status (20% of HTN cohort per spec)
  isNocturnalNonDipper?: boolean;
  
  // Validation
  curveSmooth: boolean;
  curveContinuous: boolean;
}

// ============= ARRHYTHMIA → rPPG DISTORTION =============

export interface ArrhythmiaRPPGDistortion {
  individualId: string;
  episodeId: string;
  
  // Distortion Mapping
  irregularPeakSpacing: number;
  variableAmplitude: number;
  missingBeats: number;
  
  // Derived Scores (not rhythm labels)
  rhythmIrregularityScore: number;
  confidenceDegradation: number;
  
  // No direct rhythm label exposure
  rhythmLabelExposed: false;
}

// ============= FAIRNESS AUDIT =============

export interface FairnessReport {
  pipelineVersion: string;
  generatedAt: string;
  
  // Subgroup Performance
  fitzpatrickPerformance: Record<FitzpatrickType, SubgroupMetrics>;
  regionPerformance: Record<SyntheticRegion, SubgroupMetrics>;
  genderPerformance: Record<BiologicalSex, SubgroupMetrics>;
  
  // Extended Demographic Axes (Composite Fairness)
  bmiPerformance?: Record<BMICategory, SubgroupMetrics>;
  diseasePerformance?: Record<string, SubgroupMetrics>;
  
  // Disparity Analysis - HR
  maxHRErrorDelta: number;
  maxArrhythmiaRecallDelta: number;
  maxSQIDelta: number;
  
  // Disparity Analysis - BP (BP Authority Pattern)
  maxSBPErrorDelta?: number;    // Target ≤ 3%
  maxDBPErrorDelta?: number;    // Target ≤ 3%
  bpFairnessPassedWithinThreshold?: boolean;
  
  // Composite Fairness (Multi-Metric)
  compositeScore?: number;
  compositeVerdict?: 'PASS' | 'WARN' | 'FAIL';
  relativeErrorRatio?: number;
  calibrationGap?: number;
  outcomeConsistency?: number;
  sampleSizeWarnings?: string[];
  overNormalizationWarnings?: string[];
  
  // Validation
  allDeltasWithinThreshold: boolean; // ≤3%
  pipelineFailedOnViolation: boolean;
}

export interface SubgroupMetrics {
  count: number;
  hrError: number;
  arrhythmiaRecall: number;
  sqi: number;
  p95Error: number;
  
  // BP Metrics (BP Authority Pattern)
  sbpError?: number;    // SBP error for this subgroup
  dbpError?: number;    // DBP error for this subgroup
}

/**
 * SECTION 10 COMPLIANT: Extended metrics with LOW_CONF frequency tracking
 * Tracks confidence distribution across subgroups for fairness-aware calibration
 */
export interface ExtendedSubgroupMetrics extends SubgroupMetrics {
  lowConfidenceFrequency: number;  // Percentage of samples with LOW_CONF
  confidenceDistribution: {
    high: number;   // > 0.8
    medium: number; // 0.5 - 0.8
    low: number;    // < 0.5
  };
}

// ============= DATA REMEDIATION TYPES (FAIRNESS FIX) =============

/**
 * Remediated rPPG output with hard fusion HR and BP Authority Pattern
 * Created by DataRemediationService for fairness audit compliance
 */
export interface RemediatedRPPGOutput extends RPPGSynthesisOutput {
  // Hard Fusion HR components (70/30 timing:amplitude)
  hrTiming: number;           // 70% weight - from autocorrelation, zero-crossing, IBI
  hrModel: number;            // 30% weight - from peak detection
  hrFinal: number;            // Fused result
  timingConfidence?: number;  // HR timing confidence (0-1)
  
  // BP Authority Pattern components (FAIRNESS-CRITICAL)
  sbpTiming: number;          // PTT-based SBP (timing-dominant, low optical bias)
  sbpModel: number;           // Amplitude-based SBP (may contain optical bias)
  sbpFinal: number;           // After authority decision
  sbpTimingConfidence: number; // SBP timing confidence (0-1)
  
  dbpTiming: number;          // PTT-based DBP (timing-dominant)
  dbpModel: number;           // Amplitude-based DBP
  dbpFinal: number;           // After authority decision
  dbpTimingConfidence: number; // DBP timing confidence (0-1)
  
  // BP Timing Features (for audit trail)
  pulseRhythmStability?: number;     // 0-1, from beat-to-beat variability
  pulseMorphologyConsistency?: number; // 0-1, from systolic upstroke stability
  pttProxy?: number;                  // Pulse transit time proxy value
  
  // Updated SQI with percentile
  sqiRaw: number;             // Original SQI value after weight update
  sqiPercentile: number;      // Percentile rank (0-100)
  sqiAcceptable: boolean;     // sqiPercentile >= 40
  
  // Normalized components (z-score + sigmoid(-1.2x))
  lssNormalized: number;      // Luminance Stability Score
  ccsNormalized: number;      // Chromatic Consistency Score
  
  // Audit trail
  remediatedAt: string;
  remediationVersion: string;
}

/**
 * BP Ground Truth Labels for synthetic data
 * Structural BP is the timing authority (similar to rollingHR for HR)
 */
export interface BPGroundTruthLabels {
  individualId: string;
  
  // Structural BP (ground truth - timing authority)
  sbpStructural: number;    // Slow-changing physiological baseline (110-135 mmHg typical)
  dbpStructural: number;    // Slow-changing physiological baseline (70-85 mmHg typical)
  
  // Functional BP deltas (may include vascular/stress components)
  sbpFunctionalDelta?: number;  // 0-35 mmHg
  dbpFunctionalDelta?: number;  // 0-20 mmHg
}

/**
 * Remediation progress tracking
 */
export interface RemediationProgress {
  runId: string;
  totalBatches: number;
  completedBatches: number;
  phase: 'loading' | 'remediating' | 'computing_percentiles' | 'saving' | 'complete';
  errors: string[];
  startedAt: string;
  estimatedTimeRemaining: number;
}

/**
 * Remediation result
 */
export interface RemediationResult {
  success: boolean;
  batchesRemediated: number;
  recordsRemediated: number;
  priorHRErrorDelta: number;
  postHRErrorDelta: number;
  priorSQIDelta: number;
  postSQIDelta: number;
  remediatedAt: string;
}

/**
 * SECTION 12 & 13 COMPLIANT: Fairness Thresholds
 * 
 * Required thresholds (block deployment if violated):
 * - HR Error Delta ≤ 3%
 * - SQI Delta ≤ 3%
 * - SBP Error Delta ≤ 3% (BP Authority Pattern)
 * - DBP Error Delta ≤ 3% (BP Authority Pattern)
 * - False Crisis Delta ≤ 1%
 * 
 * Preferred thresholds (show warning if violated):
 * - HR Error Delta ≤ 2.5%
 * - SQI Delta ≤ 2.5%
 * - SBP Error Delta ≤ 2.5%
 * - DBP Error Delta ≤ 2.5%
 */
export const FAIRNESS_THRESHOLDS = {
  required: {
    hrErrorDelta: 0.03,       // 3%
    sqiDelta: 0.03,           // 3%
    sbpErrorDelta: 0.03,      // 3% (BP Authority Pattern)
    dbpErrorDelta: 0.03,      // 3% (BP Authority Pattern)
    falseCrisisDelta: 0.01,   // 1% (stricter)
  },
  preferred: {
    hrErrorDelta: 0.025,      // 2.5%
    sqiDelta: 0.025,          // 2.5%
    sbpErrorDelta: 0.025,     // 2.5% (BP Authority Pattern)
    dbpErrorDelta: 0.025,     // 2.5% (BP Authority Pattern)
  },
} as const;

/**
 * SECTION 13: Fairness Emergency Mode State
 */
export interface FairnessEmergencyState {
  isActive: boolean;
  enteredAt: string | null;
  triggeredBy: {
    hrErrorDelta?: number;
    sqiDelta?: number;
    sbpErrorDelta?: number;   // BP Authority Pattern
    dbpErrorDelta?: number;   // BP Authority Pattern
    falseCrisisDelta?: number;
  };
  remediationAttempts: number;
  exitRequirements: {
    hrErrorDeltaRequired: number;
    sqiDeltaRequired: number;
    sbpErrorDeltaRequired?: number;   // BP Authority Pattern
    dbpErrorDeltaRequired?: number;   // BP Authority Pattern
    falseCrisisDeltaRequired: number;
    allMet: boolean;
  };
}

// ============= SCHEMA LOCK =============

export interface SchemaLock {
  version: '1.2';
  hash: string;
  lockedAt: string;
  
  // Immutability
  featureAdditionBlocked: boolean;
  featureDeletionBlocked: boolean;
  featureRenamingBlocked: boolean;
  
  // Audit
  lastVerifiedAt: string;
  verificationPassed: boolean;
}

// ============= DATA SPLIT =============

export interface DataSplit {
  totalCount: number;
  
  trainCount: number;      // 70%
  validationCount: number; // 15%
  stressCount: number;     // 15%
  
  // Stress Set Oversampling
  stressOversampling: {
    darkSkin: number;
    highBMI: number;
    arrhythmias: number;
    lowLight: number;
  };
  
  // Leakage Prevention
  identityLeakageChecked: boolean;
  noLeakageConfirmed: boolean;
}

// ============= PIPELINE VALIDATION =============

export interface PipelineValidationResult {
  pipelineVersion: string;
  validatedAt: string;
  
  // Error Metrics
  hrRppgVsEcgP95: number; // Must be ≤ ±2 bpm
  
  // Validation Checks
  noIllegalVitals: boolean;
  noPerfectPredictors: boolean;
  allConstraintsSatisfied: boolean;
  fairnessPassedWithinThreshold: boolean;
  
  // Export Decision
  exportAllowed: boolean;
  exportAbortReason?: string;
}

// ============= GENERATION PROGRESS =============

export interface GenerationProgress {
  totalIndividuals: number;
  completedIndividuals: number;
  
  currentPhase: SyntheticPipelineModule;
  phaseProgress: number;
  
  validationsPassed: number;
  validationsFailed: number;
  
  estimatedTimeRemaining: number;
  startedAt: string;
  
  errors: string[];
}

// ============= MODULE TYPES =============

export type SyntheticPipelineModule =
  | 'population'
  | 'bmi_composition'
  | 'clinical_conditions'
  | 'ecg_ground_truth'
  | 'ecg_derived_labels'
  | 'bp_vascular'
  | 'rppg_synthesis'
  | 'video_domain'
  | 'circadian_timeseries'
  | 'arrhythmia_distortion'
  | 'fairness_audit'
  | 'schema_lock'
  | 'data_split'
  | 'pipeline_validation'
  | 'coefficient_deployment'
  | 'post_training_calibration'
  | 'cause_effect_dashboard'
  | 'system_authority'
  // PhysioTrace™ Signal Enhancement Modules
  | 'microvascular_enhancement'
  | 'respiratory_cardiac_coupling'
  | 'motion_artifact_classifier'
  | 'cross_system_load'
  | 'context_anchoring'
  | 'signal_reliability'
  // NeuroCognitive Engine Training
  | 'nce_synthetic_training';

export interface ModuleConfig {
  id: SyntheticPipelineModule;
  label: string;
  description: string;
  dependencies: SyntheticPipelineModule[];
  estimatedDuration: number; // seconds
}

export const MODULE_CONFIGS: ModuleConfig[] = [
  { id: 'population', label: 'Population', description: 'Generate 500k individuals', dependencies: [], estimatedDuration: 180 },
  { id: 'bmi_composition', label: 'BMI Model', description: 'Body composition', dependencies: ['population'], estimatedDuration: 60 },
  { id: 'clinical_conditions', label: 'Clinical', description: 'Condition assignment', dependencies: ['population', 'bmi_composition'], estimatedDuration: 45 },
  { id: 'ecg_ground_truth', label: 'ECG Engine', description: 'Latent ECG generation', dependencies: ['clinical_conditions'], estimatedDuration: 180 },
  { id: 'ecg_derived_labels', label: 'ECG→HR/HRV', description: 'Gold standard labels', dependencies: ['ecg_ground_truth'], estimatedDuration: 90 },
  { id: 'bp_vascular', label: 'BP & Vascular', description: 'Hemodynamics', dependencies: ['clinical_conditions'], estimatedDuration: 60 },
  { id: 'rppg_synthesis', label: 'rPPG Synthesis', description: 'Camera signals', dependencies: ['ecg_derived_labels', 'bp_vascular'], estimatedDuration: 240 },
  { id: 'video_domain', label: 'Video Domain', description: 'Environment randomization', dependencies: ['rppg_synthesis'], estimatedDuration: 60 },
  { id: 'circadian_timeseries', label: 'Circadian', description: '24-72h series', dependencies: ['ecg_derived_labels', 'bp_vascular'], estimatedDuration: 120 },
  { id: 'arrhythmia_distortion', label: 'Arrhythmia→rPPG', description: 'Distortion mapping', dependencies: ['ecg_ground_truth', 'rppg_synthesis'], estimatedDuration: 90 },
  { id: 'fairness_audit', label: 'Fairness', description: 'Bias validation', dependencies: ['rppg_synthesis', 'video_domain'], estimatedDuration: 60 },
  { id: 'schema_lock', label: 'Schema Lock', description: 'Immutable v1.2', dependencies: [], estimatedDuration: 5 },
  { id: 'data_split', label: 'Train/Val/Stress', description: '70/15/15 split', dependencies: ['fairness_audit'], estimatedDuration: 30 },
  { id: 'pipeline_validation', label: 'Validate', description: 'Final checks', dependencies: ['data_split', 'fairness_audit', 'schema_lock'], estimatedDuration: 120 },
  { id: 'coefficient_deployment', label: 'Deploy ML', description: 'Deploy coefficients', dependencies: ['pipeline_validation'], estimatedDuration: 30 },
  { id: 'post_training_calibration', label: 'Calibration', description: 'Tune thresholds', dependencies: ['pipeline_validation'], estimatedDuration: 60 },
  { id: 'cause_effect_dashboard', label: 'Cause-Effect', description: 'Impact analysis', dependencies: ['pipeline_validation'], estimatedDuration: 30 },
  { id: 'system_authority', label: 'Authority', description: 'TRAIN/CAL/RUN', dependencies: [], estimatedDuration: 0 },
  // PhysioTrace™ Signal Enhancement Modules
  { id: 'microvascular_enhancement', label: 'Microvascular', description: 'SNR denoising pairs', dependencies: ['rppg_synthesis'], estimatedDuration: 120 },
  { id: 'respiratory_cardiac_coupling', label: 'Resp-Cardiac', description: 'Coupling vectors', dependencies: ['ecg_ground_truth', 'rppg_synthesis'], estimatedDuration: 90 },
  { id: 'motion_artifact_classifier', label: 'Motion Classify', description: 'Motion vs physiology', dependencies: ['video_domain'], estimatedDuration: 60 },
  { id: 'cross_system_load', label: 'Cross-System', description: 'Load co-movement', dependencies: ['circadian_timeseries'], estimatedDuration: 90 },
  { id: 'context_anchoring', label: 'Context Anchor', description: 'Context alignment', dependencies: ['circadian_timeseries'], estimatedDuration: 60 },
  { id: 'signal_reliability', label: 'Signal Trust', description: 'Reliability states', dependencies: ['rppg_synthesis', 'video_domain'], estimatedDuration: 45 },
  // NeuroCognitive Engine Training
  { id: 'nce_synthetic_training', label: 'NCE Training', description: 'EEG + Behavioral synthesis', dependencies: ['population', 'ecg_ground_truth'], estimatedDuration: 180 },
] as const;

// ============= NCE SYNTHETIC TRAINING TYPES =============

export interface NCECognitiveState {
  fatigue: number;       // 0-1
  attention: number;     // 0-1
  cognitive_load: number; // 0-1
  neuro_risk: number;    // 0-1
}

/** 19 channels × 5 bands (delta, theta, alpha, beta, gamma) */
export type NCEEEGBandPowers = number[][];

export interface NCEBehavioralSignals {
  blink_rate: number;           // blinks/min
  gaze_stability: number;      // 0-1
  saccade_speed: number;       // 0-1 normalized
  expression_variability: number; // 0-1
  pupil_diameter: number;      // mm
  fixation_duration: number;   // ms
}

export interface NCESyntheticRecord {
  individualId: string;
  cognitiveState: NCECognitiveState;
  eegBandPowers: NCEEEGBandPowers;
  behavioralSignals: NCEBehavioralSignals;
  crossModalAlignmentScore: number;
  temporalSequence?: Array<{
    state: NCECognitiveState;
    eegSnapshot: [number, number, number, number, number];
    behaviorSnapshot: NCEBehavioralSignals;
  }>;
}

// ============= EXPORT ARTIFACTS =============

export interface ExportArtifacts {
  syntheticDataset: {
    format: 'parquet' | 'csv' | 'json';
    recordCount: number;
    sizeBytes: number;
  };
  generationRulesLog: object;
  fairnessReport: FairnessReport;
  schemaHash: string;
  auditSummary: {
    totalGenerated: number;
    passedValidation: number;
    failedValidation: number;
    governanceFlags: string[];
  };
}

// ============= VALIDATION CONSTRAINTS =============

export const VALIDATION_CONSTRAINTS = {
  // Population
  regionTolerancePercent: 1,
  
  // BMI Correlation
  bmiBodyFatCorrelation: 0.7,
  bmiFacialAdiposity: 0.6,
  
  // Clinical
  minNoConditionPercent: 30,
  
  // HR (per spec Part I, Section 2A)
  restingHRMin: 48,
  restingHRMax: 95,
  hrMean: 67,
  hrSD: 6,
  hrBoundsMin: 52,
  hrBoundsMax: 85,
  hrStableRangeMax: 8,
  hrStableSDMax: 2.5,
  
  // BP Structural baseline (per spec Part I, Section 2B)
  pulsePressureMin: 30,
  pulsePressureMax: 70,
  structuralSBPMin: 110,
  structuralSBPMax: 135,
  structuralDBPMin: 70,
  structuralDBPMax: 85,
  structuralDriftMaxPerDay: 0.5,
  
  // Functional BP delta ranges
  functionalSBPDeltaMax: 35,
  functionalDBPDeltaMax: 20,
  
  // Vascular Dominant requirements (per spec Part I, Section 2C)
  vascularDominantHTNPercent: 25,
  vascularDominantSBPExcursionMin: 15,
  vascularDominantDBPExcursionMin: 10,
  vascularDominantHRVarianceMax: 2,
  vascularDominantDurationMin: 3,
  vascularDominantDurationMax: 14,
  
  // Circadian modulation (per spec Part I, Section 2D)
  circadianBPAmplitudeMin: 5,
  circadianBPAmplitudeMax: 10,
  circadianHRAmplitudeMin: 3,
  circadianHRAmplitudeMax: 6,
  circadianPhaseShiftMax: 3,
  nocturnalNonDipperHTNPercent: 20,
  
  // SQI distribution (per spec Part I, Section 2E)
  sqiHighMin: 0.85,
  sqiHighWeight: 0.70,
  sqiMediumMin: 0.70,
  sqiMediumWeight: 0.20,
  sqiLowWeight: 0.10,
  
  // Fairness Enforcement (per System Prompt Set)
  maxPerformanceDeltaPercent: 3,        // HR Error Delta, SQI Delta
  maxFalseCrisisDeltaPercent: 1,        // False Crisis Delta (stricter)
  
  // Final Validation
  hrP95ErrorMaxBpm: 2,
} as const;

// ============= REAL DATA INTEGRATION =============

/**
 * Real data training record for hybrid synthetic + real training
 * Only includes opt-in consented scans with high SQI
 */
export interface RealDataTrainingRecord {
  userId: string;
  scanId: string;
  
  // Demographics (from user profile)
  age: number;
  sex: BiologicalSex;
  fitzpatrick: FitzpatrickType;
  bmi: number;
  bmiCategory: BMICategory;
  
  // Scan data
  heartRate: number;
  systolicBP?: number;
  diastolicBP?: number;
  spo2?: number;
  sqi: number;
  
  // HRV metrics (if available)
  hrv?: {
    sdnn?: number;
    rmssd?: number;
  };
  
  // Calibration anchors (if available)
  hasLabAnchor: boolean;
  labAnchorType?: 'blood_test' | 'clinical_device' | 'certified_reference';
  labAnchorDate?: string;
  
  // Consent tracking
  consentForTraining: boolean;
  consentTimestamp: string;
  consentVersion?: string;
}

/**
 * Training dataset composition tracking
 * Used for audit and compliance reporting
 */
export interface TrainingDatasetComposition {
  syntheticRecords: number;
  realRecords: number;
  realDataRatio: number;  // 0-1, recommended max 0.3 for synthetic-dominant
  
  // Breakdown by data type
  byDataType: {
    population: { synthetic: number; real: number };
    ecg: { synthetic: number; real: number };
    rppg: { synthetic: number; real: number };
    bp: { synthetic: number; real: number };
    bmi: { synthetic: number; real: number };
  };
  
  // Fairness distribution in real data
  realDataFitzpatrickDistribution?: Record<FitzpatrickType, number>;
  realDataAgeDistribution?: Record<AgeBand, number>;
  realDataBMIDistribution?: Record<BMICategory, number>;
  
  // Validation
  realDataSufficientlyDiverse: boolean;
  minimumSubgroupSize: number;
}

/**
 * Real data integration configuration
 */
export interface RealDataConfig {
  enabled: boolean;
  maxRatio: number;  // Max 30% real data (0.3)
  prioritizeCalibrated: boolean;
  minSQI: number;  // Minimum SQI for inclusion (default 0.7)
  requireLabAnchor: boolean;
  consentRequired: boolean;
}

/**
 * Default real data configuration (conservative)
 */
export const DEFAULT_REAL_DATA_CONFIG: RealDataConfig = {
  enabled: false,  // Off by default
  maxRatio: 0.3,   // Max 30% real data
  prioritizeCalibrated: true,
  minSQI: 0.7,
  requireLabAnchor: false,
  consentRequired: true,
} as const;

/**
 * Data source status for UI indicators
 */
export interface DataSourceStatus {
  source: 'population' | 'ecg' | 'rppg' | 'bp' | 'bmi' | 'real_data';
  label: string;
  status: 'available' | 'loading' | 'loaded' | 'unavailable' | 'disabled';
  count: number;
  usedInTraining: boolean;
}
