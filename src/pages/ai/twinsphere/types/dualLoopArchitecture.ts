/**
 * Forecura Dual-Loop Digital Twin Architecture Types
 * 
 * LOOP A: Clinical Digital Twin (Production Inference)
 * LOOP B: Shadow Learning Engine (Offline ML Enhancement)
 * 
 * These loops MUST NEVER share runtime state, inference paths, or control logic.
 */

// ==================== LOOP A: Clinical Digital Twin ====================

/** Model version tracking for locked, versioned ML models */
export interface LockedModelVersion {
  modelId: string;
  version: string;
  frozenAt: string;
  validationHash: string;
  clinicallyValidated: boolean;
}

/** Confidence output required for every parameter */
export interface ConfidenceOutput {
  value: number;
  confidence: number;
  signalQuality: number;
  gatingDecision: GatingDecision;
  modelVersion: LockedModelVersion;
}

/** Clinical inference result with mandatory confidence */
export interface ClinicalInferenceResult {
  parameterId: string;
  parameterName: string;
  output: ConfidenceOutput;
  timestamp: string;
  baselineReference: number;
  varianceEnvelope: { lower: number; upper: number };
  requiresRescan: boolean;
  clinicalSafetyOverride: boolean;
}

/** Allowed adaptations in clinical loop (statistical only) */
export interface AllowedAdaptation {
  type: 'baseline_update' | 'variance_envelope' | 'confidence_weighting';
  parameter: string;
  previousValue: number;
  newValue: number;
  timestamp: string;
  reason: string;
}

/** Forbidden actions that must be blocked */
export type ForbiddenAction = 
  | 'online_learning'
  | 'parameter_self_optimization'
  | 'dynamic_model_replacement'
  | 'cross_session_ml_smoothing'
  | 'shadow_learning_consumption';

// ==================== Consistency & Gating Engine ====================

/** Gating decision types */
export type GatingDecision = 
  | 'pass'
  | 'confidence_downgrade'
  | 'request_rescan'
  | 'blocked';

/** Constraint violation types */
export type ConstraintViolationType =
  | 'physiological_envelope_breach'
  | 'variance_bound_exceeded'
  | 'cross_signal_contradiction'
  | 'temporal_plausibility_failure'
  | 'intra_scan_inconsistency';

/** Gating decision with full traceability */
export interface GatingResult {
  parameterId: string;
  decision: GatingDecision;
  violations: ConstraintViolationType[];
  confidenceImpact: number;
  deterministic: true; // Always deterministic, no ML
  rulesFired: string[];
  timestamp: string;
}

/** Physiological envelope for constraint validation */
export interface PhysiologicalEnvelope {
  parameterId: string;
  baselineValue: number;
  lowerBound: number;
  upperBound: number;
  historicalVariance: number;
  lastUpdated: string;
}

// ==================== LOOP B: Shadow Learning Engine ====================

/** Allowed data for shadow learning (de-identified only) */
export interface ShadowLearningInput {
  // Allowed data
  deIdentifiedMultimodalInputs: Record<string, number[]>;
  signalQualityMetrics: Record<string, number>;
  confidenceScores: Record<string, number>;
  anonymizedBaselineVectors: number[];
  varianceEnvelopes: Record<string, { lower: number; upper: number }>;
  gatingDecisions: GatingResult[];
  driftIndicators: DriftIndicator[];
  scanContextMetadata: ScanContextMetadata;
}

/** Data types that shadow learning must NEVER consume */
export type ForbiddenLearningData =
  | 'diagnoses'
  | 'user_facing_classifications'
  | 'provider_actions'
  | 'clinical_overrides'
  | 'patient_identity';

/** Drift indicator for shadow analysis */
export interface DriftIndicator {
  parameterId: string;
  driftMagnitude: number;
  driftDirection: 'increasing' | 'decreasing' | 'unstable';
  detectedAt: string;
  significanceScore: number;
}

/** Scan context metadata (non-clinical) */
export interface ScanContextMetadata {
  scanDuration: number;
  environmentalConditions: string;
  deviceIdentifier: string; // anonymized
  signalAcquisitionQuality: number;
  timestamp: string;
}

/** Shadow learning output (advisory only) */
export interface ShadowLearningOutput {
  sessionId: string;
  proposedFeatures: ProposedFeature[];
  constraintHypotheses: ConstraintHypothesis[];
  modelImprovementSuggestions: string[];
  cohortInsights: CohortInsight[];
  timestamp: string;
  isAdvisoryOnly: true; // Always advisory
  cannotAutoApply: true; // Never auto-applied
}

export interface ProposedFeature {
  featureId: string;
  description: string;
  expectedImpact: number;
  validationRequired: boolean;
}

export interface ConstraintHypothesis {
  constraintId: string;
  hypothesis: string;
  evidenceStrength: number;
  requiresReview: boolean;
}

export interface CohortInsight {
  cohortDescriptor: string;
  insight: string;
  sampleSize: number;
  confidenceInterval: { lower: number; upper: number };
}

// ==================== Learning Artifact Generator ====================

/** Learning artifact types */
export type LearningArtifactType =
  | 'feature_importance_report'
  | 'error_distribution'
  | 'bias_fairness_analysis'
  | 'signal_robustness_metrics'
  | 'candidate_model_summary'
  | 'constraint_refinement_proposal';

/** Learning artifact with versioning and traceability */
export interface LearningArtifact {
  artifactId: string;
  type: LearningArtifactType;
  version: string;
  createdAt: string;
  content: Record<string, unknown>;
  isAdvisoryOnly: true;
  cannotAutoApply: true;
  traceable: true;
  auditTrail: AuditEntry[];
}

// ==================== Model Promotion Orchestrator ====================

/** Deployment flow stages */
export type DeploymentStage =
  | 'shadow_learning'
  | 'offline_evaluation'
  | 'clinical_validation'
  | 'versioned_release'
  | 'production';

/** Model promotion request */
export interface ModelPromotionRequest {
  modelId: string;
  currentStage: DeploymentStage;
  requestedStage: DeploymentStage;
  offlineEvaluationPassed: boolean;
  clinicalValidationPassed: boolean;
  versionFrozen: boolean;
  requestedBy: string;
  timestamp: string;
}

/** Model promotion result */
export interface ModelPromotionResult {
  modelId: string;
  approved: boolean;
  newStage: DeploymentStage;
  rollbackAvailable: boolean;
  deploymentLogId: string;
  timestamp: string;
}

// ==================== Audit & Compliance Guard ====================

/** Audit entry types */
export type AuditEventType =
  | 'model_version_used'
  | 'gating_decision'
  | 'confidence_calculation'
  | 'deployment_event'
  | 'cross_loop_violation_blocked'
  | 'forbidden_action_prevented';

/** Immutable audit entry */
export interface AuditEntry {
  entryId: string;
  eventType: AuditEventType;
  timestamp: string;
  details: Record<string, unknown>;
  modelVersion?: string;
  immutable: true;
}

/** Compliance status */
export interface ComplianceStatus {
  isCompliant: boolean;
  lastAuditTimestamp: string;
  undocumentedChanges: number;
  silentDriftDetected: boolean;
  crossLoopContamination: boolean;
  violations: ComplianceViolation[];
}

export interface ComplianceViolation {
  violationId: string;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  detectedAt: string;
  resolved: boolean;
}

// ==================== Cross-Loop Isolation Guard ====================

/** Isolation violation types */
export type IsolationViolationType =
  | 'shared_memory_access'
  | 'shared_runtime_variable'
  | 'shared_model_reference'
  | 'bidirectional_call'
  | 'learning_to_inference_pull'
  | 'inference_to_learning_push'
  | 'live_behavior_modification';

/** Isolation guard result */
export interface IsolationGuardResult {
  actionAttempted: string;
  isViolation: boolean;
  violationType?: IsolationViolationType;
  blocked: boolean;
  logged: boolean;
  timestamp: string;
}

// ==================== System Architecture Summary ====================

/** Complete dual-loop architecture state */
export interface DualLoopArchitectureState {
  // Loop A: Clinical Digital Twin
  clinicalLoop: {
    status: 'active' | 'paused' | 'error';
    activeModelVersions: LockedModelVersion[];
    recentInferences: ClinicalInferenceResult[];
    gatingEngineStatus: 'operational' | 'degraded';
    lastInferenceTimestamp: string;
  };
  
  // Loop B: Shadow Learning Engine
  shadowLoop: {
    status: 'offline' | 'processing' | 'idle';
    isNonClinical: true;
    recentArtifacts: LearningArtifact[];
    pendingPromotions: ModelPromotionRequest[];
    lastProcessingTimestamp: string;
  };
  
  // Cross-Loop Isolation
  isolationGuard: {
    status: 'enforced' | 'warning' | 'breach';
    recentViolationAttempts: IsolationGuardResult[];
    lastCheckTimestamp: string;
  };
  
  // Audit & Compliance
  compliance: ComplianceStatus;
  
  // System Summary
  systemHealth: 'healthy' | 'degraded' | 'critical';
  lastUpdated: string;
}

/** Architecture component names (for IP clarity) */
export const ARCHITECTURE_COMPONENT_NAMES = {
  CLINICAL_TWIN: 'Clinical Digital Twin',
  GATING_ENGINE: 'Consistency & Gating Engine',
  SHADOW_LEARNING: 'Shadow Learning Engine',
  ARTIFACT_GENERATOR: 'Learning Artifact Generator',
  PROMOTION_ORCHESTRATOR: 'Model Promotion Orchestrator',
  AUDIT_GUARD: 'Audit & Compliance Guard',
  ISOLATION_GUARD: 'Cross-Loop Isolation Guard',
} as const;

/** One-line summary for internal docs */
export const ARCHITECTURE_SUMMARY = 
  'Forecura implements a dual-loop architecture where clinical inference is locked and stateful, while ML learning occurs asynchronously in an isolated shadow pipeline that only informs future versioned releases.';
