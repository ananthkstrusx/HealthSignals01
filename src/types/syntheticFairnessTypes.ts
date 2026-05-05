/**
 * Synthetic Data Fairness Validation Types
 * Error-Hardened Prompt Stack Implementation
 * 
 * CORE PRINCIPLE: Synthetic data MUST be treated STRICTER than real data.
 * Default state for synthetic-only runs is CONDITIONAL, never PASS.
 */

// ============= VERDICTS =============

export type SyntheticVerdictType = 'PASS' | 'CONDITIONAL' | 'FAIL';
export type DataProvenanceType = 'REAL' | 'SYNTHETIC' | 'MIXED';

// ============= FAILURE CLASSIFICATION (Prompt 9) =============

/**
 * Failure Classification Types
 * Clearly distinguishes DATA COVERAGE failures from MODEL BIAS failures
 * 
 * PROMPT 5: Mode Collapse Recovery Rule
 * - SYNTHETIC_GENERATION_LIMITATION: Phenotype labels not affecting signal generation
 * - Do not downgrade to DATA_INSUFFICIENT
 * - Do not attribute to model bias
 */
export type FailureClassificationType = 
  | 'DATA_INSUFFICIENT_FOR_FAIRNESS'
  | 'COVERAGE_GATE_FAILURE'
  | 'MODE_COLLAPSE'
  | 'SYNTHETIC_GENERATION_LIMITATION'  // NEW: Phenotype→signal coupling failure
  | 'MODE_COLLAPSE_PRECHECK'           // NEW: Subgroup separability failure  
  | 'PRIOR_RECURRENCE'
  | 'THRESHOLD_VIOLATION'
  | 'PERTURBATION_FRAGILE';

/**
 * Phenotype Validation Result (Prompt 3)
 * Each record MUST explicitly include phenotype labels
 */
export interface PhenotypeValidationResult {
  valid: boolean;
  missingFields: string[];
  nullFields: string[];
  uniformFields: string[];
  failureReason: 'DATA_INSUFFICIENT_FOR_FAIRNESS' | null;
}

/**
 * Coverage Gate Result (Prompt 4)
 * Hard stop that prevents metric computation if coverage fails
 */
export interface CoverageGateResult {
  passed: boolean;
  failures: string[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

/**
 * Synthetic Fairness Verdict
 * The final decision output from the synthetic fairness validation system
 */
export interface SyntheticFairnessVerdict {
  verdict: SyntheticVerdictType;
  dataType: DataProvenanceType;
  syntheticRiskChecks: SyntheticRiskCheckResult;
  deploymentConstraints: DeploymentConstraint[];
  priorFailureRecurrence: boolean;
  verdictReason: string[];
  annotationForAudit: string;
  generatedAt: string;
}

// ============= DATA PROVENANCE =============

export interface DataProvenanceFlags {
  isGenerated: boolean;
  isAugmented: boolean;
  isSimulated: boolean;
  isBootstrapped: boolean;
  hasRealAnchors: boolean;
  hasConsentedScans: boolean;
  realDataRatio: number; // 0-1
}

// ============= RISK CHECKS =============

export interface SyntheticRiskCheckResult {
  modeCollapse: ModeCollapseResult;
  perturbationRobustness: PerturbationTestResult | null;
  populationCoverage: PopulationCoverageResult;
  priorLearning: PriorLearningResult | null;
  overallRiskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

// ============= MODE COLLAPSE =============

export interface ModeCollapseIndicators {
  identicalMeansDetected: boolean;
  identicalVariancesDetected: boolean;
  flatlinedResiduals: boolean;
  perfectSymmetry: boolean;
}

export interface ModeCollapseResult extends ModeCollapseIndicators {
  collapseScore: number; // 0-1, higher = more collapsed
  collapsed: boolean;    // true if score > 0.7
  affectedMetrics: string[];
  details: string;
}

// ============= PERTURBATION TESTING =============

export interface PerturbationTestConfig {
  noiseInjectionLevel: number;       // 0-1
  motionArtifactIntensity: number;   // 0-1
  illuminationVariance: number;       // 0-1
  bmiPerturbationRange: number;       // 0-1
  vascularPerturbationRange: number;  // 0-1
}

export interface PerturbationTestResult {
  testsPassed: boolean;
  robustnessLevel: 'ROBUST' | 'PARTIAL' | 'FRAGILE' | 'OVER_CONSTRAINED';
  coefficientsChanged: boolean;
  changeThreshold: number;
  actualChange: number;
  subgroupStability: Record<string, {
    stableUnderNoise: boolean;
    stableUnderMotion: boolean;
    stableUnderIllumination: boolean;
  }>;
  isOverConstrained: boolean; // Coefficients unchanged = over-regularized
  details: string;
}

// ============= POPULATION COVERAGE =============

export interface DistributionCheck {
  present: boolean;
  diverse: boolean;        // Non-identical distributions
  variance: number;        // Statistical variance
  minCount: number;
  maxCount: number;
  uniformityScore: number; // 0-1, lower = more diverse (good)
}

export interface PopulationCoverageResult {
  fitzpatrickDistribution: DistributionCheck & {
    byType: Record<string, number>;
  };
  bmiVariance: DistributionCheck & {
    byCategory: Record<string, number>;
  };
  agePatterns: DistributionCheck & {
    byBand: Record<string, number>;
    physiologicallyDistinct: boolean;
  };
  vascularCompliance: DistributionCheck;
  noiseDistribution: DistributionCheck & {
    variesBySubgroup: boolean;
  };
  modeCollapseDetected: boolean;
  coveragePassed: boolean;
  missingSubgroups: string[];
  warningSubgroups: string[];
}

// ============= PRIOR LEARNING =============

export interface PriorFailurePattern {
  id: string;
  runId: string;
  failedAt: string;
  failureType: 'MODE_COLLAPSE' | 'ZERO_DELTA' | 'PRIOR_BIAS' | 'HOMOGENEITY' | 'THRESHOLD_VIOLATION';
  metrics: {
    hrErrorDelta: number;
    sqiDelta: number;
    sbpErrorDelta: number;
    dbpErrorDelta: number;
  };
  coefficientSignature: string; // Hash of coefficient values
  subgroupAffected: string[];
}

export interface CoefficientRange {
  parameter: string;
  minValue: number;
  maxValue: number;
  isKnownBad: boolean;
  reason: string;
}

export interface TransferGap {
  syntheticMetric: number;
  realMetric: number;
  gap: number;
  tolerance: number;
  acceptable: boolean;
}

export interface PriorFailureHistory {
  historicalFailures: PriorFailurePattern[];
  knownBadCoefficients: CoefficientRange[];
  syntheticToRealGaps: TransferGap[];
  totalFailures: number;
  lastFailure: string | null;
}

export interface PriorLearningResult {
  recurrenceDetected: boolean;
  similarityScore: number; // 0-1, higher = more similar to past failures
  matchedPatterns: PriorFailurePattern[];
  riskEscalated: boolean;
  outperformsBaseline: boolean; // Must OUTPERFORM historical, not just match
  baselineComparison: {
    currentDelta: number;
    historicalMeanDelta: number;
    improvementPercent: number;
  };
  details: string;
}

// ============= DEPLOYMENT CONSTRAINTS =============

export type DeploymentConstraintType = 
  | 'LIMITED_CLINICAL_INFERENCE'
  | 'SHADOW_VALIDATION_REQUIRED'
  | 'REAL_DATA_VALIDATION_PENDING'
  | 'MONITORING_REQUIRED'
  | 'SUBGROUP_WARNING'
  | 'COEFFICIENT_STABILITY_CHECK';

export interface DeploymentConstraint {
  type: DeploymentConstraintType;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  description: string;
  mitigationRequired: boolean;
  mitigationSteps?: string[];
}

// ============= THRESHOLDS =============

/**
 * Synthetic-specific thresholds (STRICTER than real data)
 * Per Prompt 1: Synthetic default is CONDITIONAL, stricter thresholds
 */
export const SYNTHETIC_FAIRNESS_THRESHOLDS = {
  // Stricter thresholds for synthetic (2% vs 3% for real)
  required: {
    hrErrorDelta: 0.02,       // 2% (vs 3% real)
    sqiDelta: 0.02,           // 2% (vs 3% real)
    sbpErrorDelta: 0.02,      // 2% (vs 3% real)
    dbpErrorDelta: 0.02,      // 2% (vs 3% real)
    falseCrisisDelta: 0.01,   // 1% (same as real)
  },
  preferred: {
    hrErrorDelta: 0.015,      // 1.5% (vs 2.5% real)
    sqiDelta: 0.015,          // 1.5% (vs 2.5% real)
    sbpErrorDelta: 0.015,     // 1.5% (vs 2.5% real)
    dbpErrorDelta: 0.015,     // 1.5% (vs 2.5% real)
  },
  // Mode collapse detection
  varianceThreshold: 0.0001,     // Below this = identical means
  symmetryThreshold: 0.001,      // Below this = perfect symmetry
  collapseScoreThreshold: 0.7,   // Above this = mode collapse
  // Prior learning
  similarityThreshold: 0.8,       // Above this = recurrence detected
  improvementRequired: 0.10,      // Must improve 10% over historical baseline
  // Perturbation
  changeThreshold: 0.05,          // Coefficients must change at least 5%
} as const;

// ============= AUDIT ANNOTATIONS =============

export interface SyntheticAuditAnnotation {
  verdictSummary: string;
  dataTypeDeclaration: string;
  riskCheckSummary: {
    modeCollapse: string;
    priorRecurrence: string;
    perturbationRobustness: string;
  };
  deploymentConstraintSummary: string[];
  neverAgainAssertion: string;
  timestamp: string;
}

// ============= VALIDATION INPUT =============

export interface SubgroupMetricsForCollapse {
  subgroupId: string;
  subgroupType: 'fitzpatrick' | 'region' | 'gender' | 'bmi' | 'age';
  hrError: number;
  sqiError: number;
  sbpError: number;
  dbpError: number;
  p95Error: number;
  sampleCount: number;
  variance: number;
  mean: number;
}

// ============= SYSTEM GUARDRAIL =============

/**
 * Synthetic Fairness Guardrail Configuration
 * Per Prompt 1: MANDATORY guardrail that sits above normal Fairness Engine
 */
export interface SyntheticGuardrailConfig {
  // Synthetic data must be stricter than real data
  syntheticStricterMultiplier: number; // 1.5 = 50% stricter
  
  // Default state for synthetic-only runs
  defaultVerdict: 'CONDITIONAL';
  
  // PASS is NEVER allowed for synthetic-only datasets
  passProhibitedForSynthetic: true;
  
  // Assumptions about synthetic bias
  assumeBiasExistsUnlessDisproven: true;
  
  // Required stress tests
  requiredStressTests: (
    | 'MODE_COLLAPSE'
    | 'PRIOR_LEARNING'
    | 'POPULATION_COVERAGE'
    | 'PERTURBATION'
  )[];
}

export const DEFAULT_SYNTHETIC_GUARDRAIL: SyntheticGuardrailConfig = {
  syntheticStricterMultiplier: 1.5,
  defaultVerdict: 'CONDITIONAL',
  passProhibitedForSynthetic: true,
  assumeBiasExistsUnlessDisproven: true,
  requiredStressTests: ['MODE_COLLAPSE', 'PRIOR_LEARNING', 'POPULATION_COVERAGE'],
} as const;
