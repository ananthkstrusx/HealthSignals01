/**
 * TwinSphere™ Governance-Driven Digital Twin Intelligence Types
 * Control-plane bridge for governance-aware Twin behavior
 */

// === Output Parameters (migrated from legacy vitalfusionGovernance) ===
export type OutputParameter = 
  | 'hr' | 'rr' | 'spo2' | 'bp_systolic' | 'bp_diastolic' | 'bp_trend'
  | 'hrv' | 'hb_proxy' | 'hba1c' | 'glucose_eag' | 'cholesterol_proxy'
  | 'electrolyte_stability' | 'neuro_risk' | 'cognitive_load';

export interface SubgroupPerformance {
  subgroupId: string;
  subgroupType: 'country' | 'age_band' | 'gender' | 'fitzpatrick' | 'risk_proxy';
  subgroupValue: string;
  sampleSize: number;
  mae: number;
  sensitivity: number;
  specificity: number;
  accuracy: number;
  isBelowThreshold: boolean;
  confidenceInterval: { lower: number; upper: number };
}

export interface BiasAnalysisReport {
  analysisDate: string;
  totalSamples: number;
  subgroups: SubgroupPerformance[];
  worstCaseBins: SubgroupPerformance[];
  maeHeatmap: {
    rows: string[];
    cols: string[];
    values: number[][];
  };
  flaggedSubgroups: SubgroupPerformance[];
}

export type DriftType = 
  | 'accuracy_drift'
  | 'sensitivity_drift'
  | 'bias_regression'
  | 'suppression_increase'
  | 'distribution_shift';

export interface GovernanceAlert {
  id: string;
  type: DriftType | 'threshold_breach' | 'bias_flag' | 'retraining_recommended';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  description: string;
  affectedParameters: OutputParameter[];
  affectedSubgroups: string[];
  recommendedAction: 'retraining' | 'freeze_rollout' | 'investigate' | 'adjust_threshold';
  createdAt: string;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  resolved: boolean;
  resolvedAt?: string;
}

// === Parameter Update Policies ===
export type UpdateMode = 
  | 'immediate'              // HR, RR - update if confidence ≥ threshold
  | 'rolling_average'        // HRV - 7-14 day rolling average
  | 'sustained_trend'        // SpO2 - update only if trend persists
  | 'sustained_deviation'    // BP - update on sustained deviation
  | 'longitudinal_trend'     // Hb, HbA1c - longitudinal trend only
  | 'derived'                // Glucose eAG - derived from HbA1c
  | 'sustained_instability'  // Electrolytes - update if instability persists
  | 'multi_signal_confirmation'; // Neuro-risk - require multiple signals

export interface TwinUpdatePolicy {
  parameter: OutputParameter;
  mode: UpdateMode;
  confidenceThreshold: number;
  minObservations?: number;
  windowDays?: number;
  deviationThreshold?: number;
  sourceParameter?: OutputParameter; // For derived parameters
  requiredSignals?: number; // For multi-signal confirmation
  persistenceWindow?: string; // e.g., '48h'
}

// === Twin Stability State ===
export type StabilityState = 'stable' | 'monitoring' | 'updating' | 'frozen';

export interface TwinStabilityMetrics {
  parameter: OutputParameter;
  state: StabilityState;
  consistencyScore: number; // 0-100
  observationsCount: number;
  lastUpdate: string;
  lastValue: number;
  rollingAverage?: number;
  trend: 'improving' | 'stable' | 'declining';
  monotonicity: {
    enforced: boolean;
    violations: number;
  };
  dampingApplied: boolean;
}

// === Population-to-Individual Scaling ===
export interface PopulationScalingFactors {
  countryCode: string;
  fitzpatrickType: number;
  ageRange: string;
  genderBias: number;
  baseConfidence: number;
  scaledConfidence: number;
  scalingReason: string;
  reliabilityScore: number;
}

export interface ConfidenceScalingResult {
  originalConfidence: number;
  scaledConfidence: number;
  scalingFactors: PopulationScalingFactors;
  delayRecommended: boolean;
  delayReason?: string;
}

// === Bias-Aware Behavior ===
export interface BiasFlag {
  parameter: OutputParameter;
  subgroup: string;
  flagType: 'performance_below_threshold' | 'sample_size_insufficient' | 'drift_detected';
  severity: 'low' | 'medium' | 'high';
  freezeRecommended: boolean;
  message: string;
  detectedAt: string;
}

export interface BiasAwareBehavior {
  parameter: OutputParameter;
  isFrozen: boolean;
  freezeReason?: string;
  freezeStartedAt?: string;
  resumeConditions: string[];
  currentStatus: 'active' | 'monitoring' | 'frozen';
  displayMessage: string;
}

// === Twin Update Decision ===
export interface TwinUpdateDecision {
  parameter: OutputParameter;
  shouldUpdate: boolean;
  reason: string;
  confidence: number;
  governanceFactors: {
    biasFlags: BiasFlag[];
    populationScaling: ConfidenceScalingResult;
    stabilityCheck: boolean;
    consistencyCheck: boolean;
  };
  recommendedAction: 'update' | 'delay' | 'freeze' | 'monitor';
  nextEvaluationAt?: string;
}

// === Explainability (User-Facing) ===
export interface TwinExplainability {
  parameter: OutputParameter;
  currentValue: number;
  confidenceLevel: 'high' | 'medium' | 'low';
  confidenceExplanation: string; // Plain English
  timeWindow: string; // e.g., "Based on your last 7 days of readings"
  populationCalibrationApplied: boolean;
  calibrationExplanation?: string;
  updateStatus: 'updated' | 'delayed' | 'suppressed' | 'monitoring';
  updateStatusReason: string; // Plain English, non-medical
  lastUpdated: string;
  nextExpectedUpdate?: string;
}

// === Control-Plane Policies ===
export interface TwinGovernancePolicies {
  approvedThresholds: {
    parameter: OutputParameter;
    threshold: number;
    countryOverride?: { countryCode: string; threshold: number }[];
  }[];
  biasFlags: BiasFlag[];
  suppressionRules: {
    parameter: OutputParameter;
    rule: string;
    active: boolean;
  }[];
  countryCalibration: {
    countryCode: string;
    calibrationFactor: number;
    lastCalibrated: string;
  }[];
  globalSettings: {
    minObservationsForUpdate: number;
    defaultConfidenceThreshold: number;
    biasFreezeEnabled: boolean;
    populationScalingEnabled: boolean;
  };
  lastSyncedAt: string;
}

// === Clinical/Care-Team View ===
export interface ClinicalTwinView {
  patientId: string;
  deIdentifiedId: string;
  twinState: {
    parameter: OutputParameter;
    value: number;
    confidence: number;
    trend: 'improving' | 'stable' | 'declining';
    trendDuration: string;
    governanceFlags: string[];
  }[];
  trajectories: {
    parameter: OutputParameter;
    dataPoints: { date: string; value: number; confidence: number }[];
    projectedTrend?: { date: string; value: number }[];
  }[];
  confidenceOverlays: {
    parameter: OutputParameter;
    confidenceBand: { lower: number; upper: number };
  }[];
  stabilityIndicators: TwinStabilityMetrics[];
  readOnly: true;
}

// === Feedback Loop Metrics ===
export interface TwinFeedbackMetrics {
  totalTwins: number;
  stablePercentage: number;
  monitoringPercentage: number;
  alertPercentage: number;
  parameterSuppressionFrequency: {
    parameter: OutputParameter;
    suppressionRate: number;
    trend: 'increasing' | 'stable' | 'decreasing';
  }[];
  confidenceDrift: {
    parameter: OutputParameter;
    driftMagnitude: number;
    direction: 'improving' | 'degrading';
  }[];
  retrainingRecommendations: {
    parameter: OutputParameter;
    reason: string;
    urgency: 'low' | 'medium' | 'high';
  }[];
  aggregatedAt: string;
}

// === Observation Types ===
export interface Observation {
  id: string;
  parameter: OutputParameter;
  value: number;
  confidence: number;
  timestamp: string;
  qualityScore: number;
  source: 'vitalfusion' | 'device' | 'manual';
}

// === Stability Requirements ===
export interface StabilityRequirements {
  parameter: OutputParameter;
  minObservations: number;
  consistencyThreshold: number;
  monotonicityEnforced: boolean;
  dampingFactor: number;
  windowSize: number;
}
