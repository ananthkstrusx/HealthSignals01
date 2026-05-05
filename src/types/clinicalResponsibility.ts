/**
 * VitalFusion Clinical Responsibility Types
 * 
 * Type definitions for the 10-principle Clinical Responsibility Engine
 * that prioritizes reliability, calibration, and transparency over raw metrics.
 */

// ============================================================================
// CORE PRINCIPLES - IMMUTABLE
// ============================================================================

export const CLINICAL_HONESTY_PRIORITY = {
  rule: "If forced to choose between higher metrics and clinical honesty, always choose clinical honesty",
  enforcement: "IMMUTABLE",
  auditRequired: true
} as const;

export const CORE_PRINCIPLES = [
  "Do not overstate precision",
  "Do not force regression where signal physics is insufficient",
  "Prefer confidence-aware outputs over point estimates",
  "Validation improves calibration, not physics"
] as const;

// ============================================================================
// PRINCIPLE 1: SIGNAL ADMISSIBILITY & QUALITY GATING
// ============================================================================

export type SignalQualityLevel = 'excellent' | 'good' | 'fair' | 'poor' | 'rejected';

export interface SignalQualityMetrics {
  sqi: number; // 0-100
  motionArtifactScore: number; // 0-100, lower is better
  lightingStability: number; // 0-100
  facialCoverage: number; // 0-100
  facialContinuity: number; // 0-100
}

export interface ClinicalAdmissibilityResult {
  isAdmissible: boolean;
  admissibilityLevel: SignalQualityLevel;
  metrics: SignalQualityMetrics;
  excludeFromModelFitting: boolean;
  excludeFromR2Computation: boolean;
  reducedConfidenceMultiplier: number; // 0.0-1.0
  reliabilityFlag: 'reliable' | 'reduced' | 'unreliable';
  exclusionRate: number;
  coverageRate: number;
  auditLog: string[];
}

export interface AdmissibilityThresholds {
  sqiMinimum: number; // Default: 60
  motionArtifactMax: number; // Default: 40
  lightingStabilityMin: number; // Default: 70
  facialCoverageMin: number; // Default: 80
  facialContinuityMin: number; // Default: 75
}

// ============================================================================
// PRINCIPLE 2: CONSISTENCY GATING (TEMPORAL PHYSIOLOGY)
// ============================================================================

export type PlausibilityStatus = 'plausible' | 'borderline' | 'implausible';

export interface PhysiologicalDeltaLimits {
  heartRate: { maxDeltaPerMinute: number }; // BPM
  systolicBP: { maxDeltaPerMinute: number }; // mmHg
  diastolicBP: { maxDeltaPerMinute: number }; // mmHg
  spo2: { maxDeltaPerMinute: number }; // %
  respiratoryRate: { maxDeltaPerMinute: number }; // breaths/min
  bloodGlucose: { maxDeltaPerMinute: number }; // mg/dL
  temperature: { maxDeltaPerMinute: number }; // °C
}

export interface ConsistencyGateEnforcement {
  isConsistent: boolean;
  plausibilityStatus: PlausibilityStatus;
  temporalWindow: {
    startTime: Date;
    endTime: Date;
    scanCount: number;
  };
  deltaViolations: Array<{
    parameter: string;
    previousValue: number;
    currentValue: number;
    delta: number;
    maxAllowedDelta: number;
    timeDeltaSeconds: number;
  }>;
  confidenceReduction: number; // Amount to reduce confidence by
  flaggedAsSignalDegradation: boolean;
  auditLog: string[];
}

// ============================================================================
// PRINCIPLE 3: FEATURE FREEZE & VALIDATION DISCIPLINE
// ============================================================================

export type FeatureFreezeMode = 'frozen' | 'evolving';
export type LearningLoop = 'online' | 'offline';

export interface FeatureFreezeState {
  mode: FeatureFreezeMode;
  isValidationCycle: boolean;
  frozenSince: Date | null;
  lastEvolutionDate: Date | null;
  frozenFormulae: string[];
  allowedLearningLayers: string[];
  currentLoop: LearningLoop;
  freezeViolations: Array<{
    timestamp: Date;
    attemptedChange: string;
    blocked: boolean;
  }>;
  auditLog: string[];
}

export interface FeatureFreezeConfig {
  autoFreezeOnValidation: boolean;
  freezableLayers: string[];
  calibrationOnlyLayers: string[];
}

// ============================================================================
// PRINCIPLE 4: POPULATION STRATIFICATION
// ============================================================================

export type OpticalDensityBand = 'light' | 'medium' | 'dark';
export type LightingBand = 'low' | 'medium' | 'high';
export type AgeBand = 'under40' | 'over40';

export interface StratificationKey {
  opticalDensity: OpticalDensityBand;
  lighting: LightingBand;
  age: AgeBand;
}

export interface StratumCalibration {
  key: StratificationKey;
  sampleCount: number;
  calibrationParameters: Record<string, number>;
  lastUpdated: Date;
  validationMetrics: {
    withinStratumR2: number | null; // null if suppressed
    mae: number;
    mape: number;
  };
}

export interface StratificationResult {
  assignedStratum: StratificationKey;
  calibration: StratumCalibration | null;
  isNewStratum: boolean;
  globalR2Suppressed: boolean; // ALWAYS true - never compute global R²
  stratumMetrics: Record<string, number>;
  auditLog: string[];
}

export interface StratificationConfig {
  opticalDensityThresholds: { lightMax: number; darkMin: number };
  lightingThresholds: { lowMax: number; highMin: number }; // lux
  ageThreshold: number; // Default: 40
  minSamplesPerStratum: number;
}

// ============================================================================
// PRINCIPLE 5: CORRECT ML TASK MAPPING
// ============================================================================

export type MLOutputType = 'continuous' | 'interval' | 'ordinal';
export type SignalSeparability = 'high' | 'medium' | 'low' | 'insufficient';

export interface MLTaskMapping {
  recommendedOutputType: MLOutputType;
  signalSeparability: SignalSeparability;
  regressionValidity: boolean;
  r2Stability: 'stable' | 'unstable' | 'negative';
  autoDowngraded: boolean;
  downgradeReason: string | null;
  outputConfig: {
    type: MLOutputType;
    intervals?: { min: number; max: number; label: string }[];
    ordinalLevels?: string[];
  };
  auditLog: string[];
}

export interface TaskMappingConfig {
  r2StabilityThreshold: number; // R² variance threshold
  negativeR2AutoDowngrade: boolean;
  separabilityThresholds: {
    highMin: number;
    mediumMin: number;
  };
}

// ============================================================================
// PRINCIPLE 6: LEARNING OBJECTIVE (ANTI-R² FAILURE)
// ============================================================================

export interface DualObjectiveResult {
  mse: number;
  spearmanRho: number;
  monotonicAgreement: number; // 0-1
  slopePreserved: boolean;
  orderingPreserved: boolean;
  combinedScore: number;
  mseWeight: number;
  rankWeight: number;
  auditLog: string[];
}

export interface DualObjectiveConfig {
  mseWeight: number; // Default: 0.5
  rankWeight: number; // Default: 0.5
  minSpearmanRho: number; // Minimum acceptable rank correlation
  slopeTolerancePct: number; // Allowed slope deviation %
}

// ============================================================================
// PRINCIPLE 7: RANGE EXPANSION & CALIBRATION
// ============================================================================

export type CalibrationMethod = 'isotonic' | 'quantile' | 'linear';

export interface RangeCalibrationResult {
  isCompressed: boolean;
  predictionVariance: number;
  targetVariance: number;
  varianceRatio: number; // pred/target, should be close to 1.0
  calibrationApplied: boolean;
  calibrationMethod: CalibrationMethod | null;
  preCalibrationRange: { min: number; max: number };
  postCalibrationRange: { min: number; max: number };
  auditLog: string[];
}

export interface RangeCalibrationConfig {
  varianceRatioMin: number; // Below this → compressed
  varianceRatioMax: number; // Above this → inflated
  preferredMethod: CalibrationMethod;
}

// ============================================================================
// PRINCIPLE 8: METRIC COMPUTATION RULES
// ============================================================================

export interface MetricGate {
  name: string;
  passed: boolean;
  reason: string;
}

export interface MetricValidationResult {
  r2Computable: boolean;
  gates: {
    adequateSQI: MetricGate;
    correctTaskFraming: MetricGate;
    stratifiedPopulation: MetricGate;
    temporalAlignment: MetricGate;
    physiologicalRange: MetricGate;
  };
  allGatesPassed: boolean;
  r2Value: number | null; // null if suppressed
  alternativeMetrics: {
    mae: number;
    mape: number;
    coverage: number;
    calibrationError: number;
  };
  suppressionReason: string | null;
  auditLog: string[];
}

export interface MetricComputationConfig {
  sqiThreshold: number;
  temporalAlignmentMaxDriftMs: number;
  physiologicalRanges: Record<string, { min: number; max: number }>;
}

// ============================================================================
// PRINCIPLE 9: OUTPUT & UI BEHAVIOR
// ============================================================================

export type ConfidenceLevel = 'low' | 'moderate' | 'high';
export type ReliabilityState = 'stable' | 'uncertain' | 'unreliable';

export interface ConfidenceBand {
  lower: number;
  estimate: number;
  upper: number;
  level: ConfidenceLevel;
}

export interface ClinicalOutputBehavior {
  confidenceBand: ConfidenceBand;
  reliabilityState: ReliabilityState;
  displayLabel: string;
  disclaimer: string;
  forbiddenPhrasesDetected: string[];
  isLabEquivalent: boolean; // Should ALWAYS be false
  formattedOutput: string;
  auditLog: string[];
}

export const MANDATORY_DISCLAIMER = "Not a diagnostic result. Medical consultation recommended." as const;

export const FORBIDDEN_PHRASES = [
  "lab-grade",
  "clinical-grade", 
  "diagnostic",
  "FDA-cleared",
  "medical device",
  "replaces blood test",
  "accurate as",
  "equivalent to"
] as const;

// ============================================================================
// PRINCIPLE 10: QA TWIN & DEPLOYMENT ENFORCEMENT
// ============================================================================

export type DeploymentDecision = 'allow' | 'block' | 'review';

export interface BaselineComparison {
  metric: string;
  baselineValue: number;
  currentValue: number;
  delta: number;
  deltaPct: number;
  degraded: boolean;
}

export interface DeploymentEnforcementResult {
  decision: DeploymentDecision;
  baselineComparisons: BaselineComparison[];
  blockingReasons: string[];
  r2Degraded: boolean;
  coverageDrop: number; // percentage points
  confidenceInflationDetected: boolean;
  lastValidatedBaseline: Date | null;
  auditTrail: Array<{
    timestamp: Date;
    decision: DeploymentDecision;
    reason: string;
    actor: string;
  }>;
}

export interface DeploymentConfig {
  r2DegradationThreshold: number; // Max allowed R² drop
  coverageDropThreshold: number; // Max allowed coverage drop %
  confidenceInflationThreshold: number; // Max allowed confidence increase
  requireManualReviewOnBlock: boolean;
}

// ============================================================================
// ORCHESTRATOR TYPES
// ============================================================================

export interface ClinicalResponsibilityInput {
  userId: string;
  scanId: string;
  signalData: {
    raw: number[];
    sqi: number;
    motionScore: number;
    lightingStability: number;
    facialCoverage: number;
    facialContinuity: number;
  };
  demographics: {
    age: number;
    skinToneProxy: number; // 0-100 optical density
  };
  environmentalContext: {
    ambientLux: number;
    timestamp: Date;
  };
  previousScans?: Array<{
    scanId: string;
    timestamp: Date;
    values: Record<string, number>;
  }>;
  currentPredictions: Record<string, number>;
  referenceValues?: Record<string, number>; // For validation
}

export interface ClinicalResponsibilityResult {
  admissibility: ClinicalAdmissibilityResult;
  consistencyGate: ConsistencyGateEnforcement;
  featureFreeze: FeatureFreezeState;
  stratification: StratificationResult;
  taskMapping: MLTaskMapping;
  dualObjective: DualObjectiveResult;
  rangeCalibration: RangeCalibrationResult;
  metricValidation: MetricValidationResult;
  outputBehavior: ClinicalOutputBehavior;
  deploymentStatus: DeploymentEnforcementResult;
  overallConfidence: number;
  clinicallyHonest: boolean; // Should ALWAYS be true
  auditTrail: ClinicalAuditEntry[];
}

export interface ClinicalAuditEntry {
  timestamp: Date;
  principle: number; // 1-10
  principleNem: string;
  action: string;
  result: string;
  metadata: Record<string, unknown>;
}

export interface ClinicalResponsibilityOptions {
  isValidationCycle?: boolean;
  forceFeatureFreeze?: boolean;
  skipDeploymentCheck?: boolean;
  debugMode?: boolean;
}

// ============================================================================
// UI STATE TYPES
// ============================================================================

export interface ClinicalResponsibilityDashboardState {
  principles: Array<{
    id: number;
    name: string;
    status: 'active' | 'warning' | 'error' | 'disabled';
    lastCheck: Date | null;
    metrics: Record<string, number | string>;
  }>;
  featureFreezeActive: boolean;
  validationCycleActive: boolean;
  deploymentBlocked: boolean;
  auditTrailVisible: boolean;
  selectedPrinciple: number | null;
}
