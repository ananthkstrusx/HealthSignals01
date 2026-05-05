/**
 * Proprietary Longitudinal Learning ML (PLLM) Types
 * 
 * A proprietary ML system that learns longitudinally, shows what it knows, and never interferes.
 * 
 * CRITICAL CONSTRAINTS:
 * - operational_binding: ALWAYS false
 * - is_ranked_recommendation: ALWAYS false
 * - is_advisory_only: ALWAYS true
 */

// ==================== Artifact Types ====================

export type PLLMArtifactType = 
  | 'genomic'
  | 'diagnostic'
  | 'cancer'
  | 'therapy'
  | 'cross_domain'
  | 'temporal'
  | 'behavioral';

export type PLLMStabilityLevel = 'low' | 'medium' | 'high';

export interface PLLMArtifact {
  id: string;
  twinId: string;
  artifactType: PLLMArtifactType;
  category: string;
  description: string;
  evidenceSummary: string | null;
  dataSources: string[];
  timeWindow: {
    start: string;
    end: string;
  } | null;
  modelId: string;
  modelVersion: string;
  confidenceScore: number;
  stabilityLevel: PLLMStabilityLevel;
  // HARD CONSTRAINTS - Always these values
  operationalBinding: false;
  isAdvisoryOnly: true;
  isRankedRecommendation: false;
  createdAt: string;
  updatedAt: string;
}

// ==================== Hypothesis Types ====================

export type PLLMHypothesisType =
  | 'variant_response'
  | 'biomarker_drift_toxicity'
  | 'imaging_lab_precursor'
  | 'temporal_association'
  | 'cross_domain_correlation';

export interface PLLMHypothesis {
  id: string;
  twinId: string;
  artifactId: string | null;
  hypothesisType: PLLMHypothesisType;
  hypothesisText: string;
  supportingEvidence: Record<string, unknown>[];
  confidenceScore: number;
  stabilityLevel: PLLMStabilityLevel;
  // HARD CONSTRAINTS
  isRankedRecommendation: false;
  isObservationalOnly: true;
  createdAt: string;
}

// ==================== Pattern Discovery Types ====================

export type PLLMPatternType =
  | 'temporal_cluster'
  | 'trajectory_similarity'
  | 'change_point'
  | 'lagged_correlation'
  | 'cross_modal'
  | 'phase_alignment';

export interface PLLMPatternDiscovery {
  id: string;
  twinId: string;
  patternType: PLLMPatternType;
  patternConfidence: number;
  evidenceWindows: Array<{ start: string; end: string }>;
  signalSources: string[];
  supportingData: Record<string, unknown>;
  modelVersion: string;
  // HARD CONSTRAINT
  internalOnly: true;
  createdAt: string;
}

// ==================== Temporal State Types ====================

export interface PLLMTemporalState {
  id: string;
  twinId: string;
  stateVector: number[];
  temporalAnchors: Array<{ timestamp: string; anchor: string }>;
  phaseAlignment: Record<string, number>;
  eventDensityEncoding: Record<string, number>;
  modelVersion: string;
  processingMetadata: Record<string, unknown>;
  // HARD CONSTRAINT
  isInternalOnly: true;
  createdAt: string;
}

// ==================== Audit Types ====================

export type PLLMAuditEventType =
  | 'artifact_created'
  | 'pattern_discovered'
  | 'hypothesis_generated'
  | 'snapshot_ingested'
  | 'model_versioned'
  | 'isolation_violation_blocked'
  | 'forbidden_action_prevented';

export interface PLLMAuditLog {
  id: string;
  eventType: PLLMAuditEventType;
  artifactId: string | null;
  modelVersion: string | null;
  operation: string;
  details: Record<string, unknown>;
  twinId: string | null;
  userId: string | null;
  // HARD CONSTRAINT
  isImmutable: true;
  createdAt: string;
}

// ==================== Snapshot Ingestion Types ====================

export type PLLMSnapshotType =
  | 'diagnostics'
  | 'ai_cancer'
  | 'ai_genomics'
  | 'therapy_timeline'
  | 'outcome_summary'
  | 'biomarker_series';

export type PLLMProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface PLLMSnapshotIngestion {
  id: string;
  twinId: string;
  snapshotType: PLLMSnapshotType;
  snapshotHash: string;
  dataVersion: string;
  timeRangeStart: string | null;
  timeRangeEnd: string | null;
  recordCount: number;
  processingStatus: PLLMProcessingStatus;
  // HARD CONSTRAINT
  isReadOnly: true;
  createdAt: string;
  processedAt: string | null;
}

// ==================== Confidence & Stability Scoring ====================

export interface PLLMConfidenceOutput {
  confidenceScore: number; // 0-1
  stabilityLevel: PLLMStabilityLevel;
  sampleSufficiency: boolean;
  temporalConsistency: boolean;
  crossModalAgreement: boolean;
  noiseSensitivity: number;
}

// ==================== PLLM State (UI State) ====================

export interface PLLMState {
  artifacts: PLLMArtifact[];
  hypotheses: PLLMHypothesis[];
  auditLogs: PLLMAuditLog[];
  snapshotIngestions: PLLMSnapshotIngestion[];
  isLoading: boolean;
  lastProcessedAt: string | null;
  totalArtifactsCount: number;
  error: string | null;
}

// ==================== Forbidden Actions (Hard Guards) ====================

export const PLLM_FORBIDDEN_ACTIONS = [
  'update_risk_score',
  'modify_alert',
  'trigger_recommendation',
  'update_clinical_model',
  'push_to_operational',
  'modify_patient_record',
  'trigger_clinical_workflow',
  'update_care_plan',
  'modify_diagnosis',
  'change_treatment_protocol',
] as const;

export type PLLMForbiddenAction = typeof PLLM_FORBIDDEN_ACTIONS[number];

// ==================== API Action Types ====================

export type PLLMAction =
  | 'get_artifacts'
  | 'get_timeline'
  | 'get_hypotheses'
  | 'get_audit_logs'
  | 'ingest_snapshot'
  | 'discover_patterns'
  | 'generate_hypotheses'
  | 'generate_artifact';

// ==================== Constants ====================

export const PLLM_MODEL_ID = 'pllm-tre-v1';
export const PLLM_MODEL_VERSION = '1.0.0';

export const PLLM_GOVERNANCE_DISCLAIMER = 
  "Exploratory learning only. Does not influence clinical decisions or care pathways.";

export const PLLM_SIMULATION_DISCLAIMER =
  "Simulation outputs are non-clinical and exploratory.";

export const PLLM_SUMMARY = 
  "A proprietary ML system that learns longitudinally, shows what it knows, and never interferes.";
