/**
 * Clinical Oversight Agent — Shared Types
 * AGENT VERSION: 2.0.0
 */

import type { GraphInsights } from '@/services/acuvital/graph/RiskGraphService';
import type { DecisionOutput } from '@/services/acuvital/agent/ClinicalAgentService';
import type { ContextBundle } from '@/services/acuvital/rag/ContextRetrievalService';

export const AGENT_VERSION = '2.0.0';

export type ValidationStatus = 'validated' | 'reduced_confidence' | 'not_validated';

export interface ChecklistItem {
  dimension: string;
  status: ValidationStatus;
  explanation: string;
  timestamp: string;
  agentVersion: string;
  /** If true, this is a precision-medicine informational dimension (P1–P4), excluded from overall status. */
  isPrecisionDimension?: boolean;
  /** Numeric score (0-1) from arbitration engine, if available */
  score?: number;
}

export interface PatientProfile {
  baselineHR?: number;     // bpm
  baselineSystolic?: number; // mmHg
  baselineDiastolic?: number; // mmHg
  baselineSpO2?: number;   // %
  stdDevHR?: number;
  stdDevSystolic?: number;
  stdDevDiastolic?: number;
  stdDevSpO2?: number;
  age?: number;
}

export interface AcuVitalEstimates {
  heartRate?: number;
  systolicBP?: number;
  diastolicBP?: number;
  spO2?: number;
  respiratoryRate?: number;
}

export interface MedicationRecord {
  id: string;
  name: string;
  medication_type?: string;
  start_date?: string;
  end_date?: string;
  status?: string;
  /** Populated after classification by drugClassifier — e.g. "Beta Blocker". For audit display only. */
  resolvedDrugClass?: string;
}

export interface CalibrationRecord {
  id: string;
  created_at: string;
  metric_type: string;
  calibration_type: string;
}

export interface PhysioTraceState {
  hrMedian?: number;
  hrIQR?: number;
  hrTrajectoryConfidence?: number;
  systolicMedian?: number;
  systolicIQR?: number;
  diastolicMedian?: number;
  diastolicIQR?: number;
  bpTrajectoryConfidence?: number;
  spO2Trend?: number[];
  rrTrend?: number[];
  isUnstable?: boolean;
}

export interface TrendHistory {
  hrHistory?: number[];
  systolicHistory?: number[];
  diastolicHistory?: number[];
  spO2History?: number[];
}

export interface ValidationInput {
  patientProfile: PatientProfile;
  medications: MedicationRecord[];
  medicationsLoaded: boolean; // true = fetched (even if empty), false = unknown
  calibrationHistory: CalibrationRecord[];
  physioTraceState: PhysioTraceState;
  acuVitalEstimates: AcuVitalEstimates;
  signalQualityScore: number; // 0-1 SQI score
  trendHistory: TrendHistory;
  scanId?: string;
  userId: string;
  /** Optional personalized expectation envelopes for Dimension 1 */
  personalizedEnvelopes?: PersonalizedEnvelopes;
}

export interface ValidationOutput {
  overallStatus: ValidationStatus;
  checklist: ChecklistItem[];
  explanation: string;
  agentVersion: string;
  timestamp: string;
  precisionContext?: PrecisionContext;
  /** Full arbitration output when run through the 10-dimension engine */
  arbitration?: ArbitrationOutput;
}

// ─── Precision Medicine Types ─────────────────────────────────────────────────

export type PhysiologicalPhase = 'Stable' | 'Adapting' | 'Recovering' | 'Drifting';

export interface PrecisionContext {
  baselineAnchoring: {
    applied: boolean;
    source: 'personal' | 'population';
    scanCount: number;
  };
  medicationModifiers: {
    applied: boolean;
    classesDetected: string[];
    cardiovascularlyRelevant: boolean;
  };
  calibrationRelevance: {
    applied: boolean;
    ageInDays: number | null;
    postMedicationChange: boolean;
  };
  trajectoryPhase: PhysiologicalPhase;
  trajectoryPhaseExplanation: string;
  trendHorizon: {
    scansUsed: number;
    timeSpanDays: number;
  };
}

export interface PersonalizedEnvelopes {
  hrMultiplier?: number;
  bpMultiplier?: number;
  spO2Multiplier?: number;
  /** If Adapting phase, shift envelope center toward recent trend direction */
  hrBaselineShift?: number;
  systolicBaselineShift?: number;
}

// ─── Arbitration Engine Types (v2.0.0) ─────────────────────────────────────────

export type ArbitrationStatus = 'valid' | 'adjusted' | 'rejected';

export interface ArbitrationDimensionResult {
  dimension: string;
  score: number; // 0-1
  hardFail: boolean;
  explanation: string;
  timestamp: string;
  agentVersion: string;
}

export interface ArbitrationOutput {
  status: ArbitrationStatus;
  finalScore: number;
  dimensionScores: Record<string, number>;
  adjustments: string[];
  confidence: number;
  checklist: ChecklistItem[];
  precisionContext?: PrecisionContext;
}

export interface ArbitrationInput extends ValidationInput {
  /** Context bundle from RAG layer */
  context?: ContextBundle;
  /** Graph insights from risk graph */
  graphInsights?: GraphInsights;
  /** Decision output from clinical agent */
  decision?: DecisionOutput;
}

export type DimensionKey =
  | 'physiological_plausibility'
  | 'cross_signal_consistency'
  | 'threshold_validation'
  | 'trajectory_validation'
  | 'confidence_bounds'
  | 'noise_artifact_rejection'
  | 'demographic_alignment'
  | 'calibration_integrity'
  | 'context_consistency'
  | 'graph_coherence';

export type DimensionWeights = Record<DimensionKey, number>;

export const DEFAULT_DIMENSION_WEIGHTS: DimensionWeights = {
  physiological_plausibility: 0.15,
  cross_signal_consistency: 0.10,
  threshold_validation: 0.10,
  trajectory_validation: 0.10,
  confidence_bounds: 0.10,
  noise_artifact_rejection: 0.10,
  demographic_alignment: 0.05,
  calibration_integrity: 0.10,
  context_consistency: 0.10,
  graph_coherence: 0.10,
};
