/**
 * PSL + IADL: Population Screening Layer + Individual Anomaly Detection Layer
 * 
 * All type definitions. Zero constants — shapes match DB JSONB structure.
 */

// ─── PSL Config (loaded from psl_screening_config) ───

export interface ConfidenceWeights {
  signal_quality: number;
  motion_inverse: number;
  temporal_stability: number;
  sensor_consistency: number;
  lighting: number;
  physiological_plausibility: number;
}

export interface ConfidenceGates {
  reject: number;   // below = reject scan
  soft: number;     // below = soft output, above = full trust
}

export interface RiskBands {
  low: number;       // percentile above = low risk
  moderate: number;  // percentile above = moderate
  elevated: number;  // percentile above = elevated, below = high
}

export interface RiskFusionWeights {
  hr_pct: number;
  hrv_inv_pct: number;
  circadian: number;
  activity: number;
}

export interface SpikeThreshold {
  delta_trigger: number; // fractional change threshold (negative = drop trigger)
}

export interface SpikeWeights {
  delta_weight: number;
  z_weight: number;
}

export interface MultiSignalPattern {
  name: string;
  signals: string[];    // e.g. ["hr_up", "hrv_down"]
  strength: 'strong' | 'moderate' | 'weak';
}

export interface TemporalRules {
  sustained_count: number;       // consecutive spikes = sustained
  drift_window_scans: number;    // window for drift detection
  drift_min_trend: number;       // minimum trend slope
}

export interface BaselineConfig {
  scan_count: number;           // last N valid scans
  min_confidence: number;       // minimum confidence for baseline inclusion
}

export interface AnomalyConfidenceFilter {
  min_confidence: number;       // below = ignore anomaly
}

export interface DistributionBlend {
  synthetic: number;
  real: number;
}

export interface TestingOverrides {
  lower_spike_factor: number;   // multiply spike thresholds by this
  log_all: boolean;
}

/** Full PSL/IADL configuration loaded from DB */
export interface PSLConfig {
  id: string;
  configVersion: string;
  confidenceWeights: ConfidenceWeights;
  confidenceGates: ConfidenceGates;
  riskBands: RiskBands;
  riskFusionWeights: RiskFusionWeights;
  spikeThresholds: Record<string, SpikeThreshold>;
  spikeWeights: SpikeWeights;
  multiSignalPatterns: MultiSignalPattern[];
  temporalRules: TemporalRules;
  baselineConfig: BaselineConfig;
  anomalyConfidenceFilter: AnomalyConfidenceFilter;
  cohortDistributions: Record<string, Record<string, DistributionStats>>;
  distributionBlend: DistributionBlend;
  testingOverrides: TestingOverrides;
}

// ─── Confidence Engine ───

export type ConfidenceGateResult = 'reject' | 'soft' | 'full';

export interface ConfidenceResult {
  score: number;
  gate: ConfidenceGateResult;
  factors: Record<string, number>;
}

// ─── Confidence Input Factors ───

export interface ConfidenceInputFactors {
  signalQuality: number;
  motion: number;              // 0 = no motion, 1 = max motion
  temporalStability: number;
  sensorConsistency: number;
  lighting: number;
  physiologicalPlausibility: number;
}

// ─── Cohort Engine ───

export interface CohortDemographics {
  region?: string;
  ethnicity?: string;
  bmiBand?: string;
  fitzpatrick?: string;
  ageBand?: string;
  gender?: string;
}

export interface CohortKey {
  key: string;               // composite key for distribution lookup
  dimensions: CohortDemographics;
}

// ─── Distribution Engine ───

export interface DistributionStats {
  p5: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
  mean: number;
  std: number;
}

// ─── Percentile Engine ───

export interface PercentileResult {
  metric: string;
  value: number;
  percentile: number;
  method: 'interpolation' | 'z_score';
}

// ─── Risk Engine ───

export type RiskLevel = 'low' | 'moderate' | 'elevated' | 'high' | 'unknown';

export interface RiskResult {
  level: RiskLevel;
  score: number;
  percentiles: Record<string, number>;
  confidenceAdjusted: boolean;
}

// ─── IADL: Baseline ───

export interface UserBaseline {
  metric: string;
  baselineValue: number;
  meanValue: number;
  stdValue: number;
  scanCount: number;
  recentValues: number[];
}

// ─── IADL: Spike Detection ───

export interface SpikeResult {
  metric: string;
  currentValue: number;
  baselineValue: number;
  delta: number;          // (current - baseline) / baseline
  zScore: number;         // (current - mean) / std
  spikeScore: number;     // weighted blend
  triggered: boolean;
}

// ─── IADL: Multi-Signal Validation ───

export interface MultiSignalResult {
  patternsMatched: string[];
  strongCorroboration: boolean;
  details: Record<string, string>;
}

// ─── IADL: Temporal Validation ───

export type AnomalyTemporalType = 'acute' | 'sustained' | 'drift' | 'none';

export interface TemporalResult {
  type: AnomalyTemporalType;
  consecutiveCount: number;
  trendSlope?: number;
}

// ─── IADL: Anomaly Result ───

export type AnomalySeverity = 'low' | 'moderate' | 'high' | 'critical';

export interface AnomalyResult {
  flag: boolean;
  type: AnomalyTemporalType;
  system: string;          // e.g. "cardio-autonomic"
  severity: AnomalySeverity;
  confidence: number;
  spikes: SpikeResult[];
  multiSignal: MultiSignalResult;
  temporal: TemporalResult;
}

// ─── Decision Engine ───

export type FinalPriority = 'normal' | 'elevated' | 'high' | 'critical';

export interface DecisionResult {
  priority: FinalPriority;
  reason: string;
  actionRecommendation: string;
  anomalyOverride: boolean;
}

// ─── DACL Types (re-exported from daclEngine for convenience) ───

export type { DiseasePrior, DACLConfig, BMIContext, DACLResult } from './daclEngine';

// ─── Final Screening Output ───

export interface ScreeningOutput {
  mode: 'population_screening_uncalibrated';
  confidence: ConfidenceResult;
  population: RiskResult;
  anomaly: AnomalyResult;
  decision: DecisionResult;
  daclResult?: import('./daclEngine').DACLResult;
  testingMode: boolean;
  debugData?: Record<string, any>;
}

// ─── Screening Input Context ───

export interface ScreeningContext {
  userId: string;
  scanId: string;
  vitals: Record<string, number | null>;
  biomarkers: Record<string, number | null>;
  demographics: CohortDemographics;
  signalQuality: number;
  motion?: number;
  temporalStability?: number;
  sensorConsistency?: number;
  lighting?: number;
  physiologicalPlausibility?: number;
  bmi?: number;
  testingMode?: boolean;
}
