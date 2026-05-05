/**
 * NeuroCognitive Engine (NCE) v1.0 — Types
 * Standalone cognitive intelligence core for Health Signals integration.
 * ENGINE VERSION: 1.0.0
 */

export const NCE_ENGINE_VERSION = '1.0.0';

export type NCEModuleId =
  | 'face'
  | 'eye'
  | 'physio'
  | 'eeg'
  | 'cross_modal'
  | 'temporal'
  | 'cognitive'
  | 'trust';

export type ContributionStatus = 'contributed' | 'unavailable' | 'insufficient_data';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type ContradictionSeverity = 'info' | 'warning' | 'critical';
export type TrajectoryDirection = 'stable' | 'improving' | 'declining';

// ─── Banded Value (No-Point-Estimate compliant) ──────────────────────────────

export interface BandedValue {
  value: number;      // midpoint 0-1
  low: number;        // lower band
  high: number;       // upper band
  label?: string;     // e.g. "Moderate"
}

// ─── Input Types ─────────────────────────────────────────────────────────────

export interface FaceLandmarkInput {
  landmarks?: number[][]; // (468, 3) flattened or nested
  confidence?: number;    // 0-1 detection confidence
}

export interface EyeTrackingInput {
  gazeX?: number;
  gazeY?: number;
  pupilDiameter?: number;
  blinkRate?: number;
  fixationDuration?: number;
  saccadeRate?: number;
  gazeStability?: number;   // 0-1
  confidence?: number;
}

export interface PhysioInput {
  heartRate?: number;
  hrvRMSSD?: number;
  hrvSDNN?: number;
  hrvLFHF?: number;
  spO2?: number;
  systolicBP?: number;
  diastolicBP?: number;
  respiratoryRate?: number;
  signalQualityScore?: number;
}

export interface EEGInput {
  channels?: number[][]; // (1000, 19) optional EEG data
  samplingRate?: number;
  confidence?: number;
}

export interface NCEInput {
  userId: string;
  timestamp?: string;
  face?: FaceLandmarkInput;
  eye?: EyeTrackingInput;
  physio?: PhysioInput;
  eeg?: EEGInput;
}

// ─── Feature Embeddings ──────────────────────────────────────────────────────

export type ZVector = number[]; // 128-dim embedding

// ─── Cognitive State ─────────────────────────────────────────────────────────

export interface CognitiveState {
  cognitive_load: BandedValue;
  fatigue: BandedValue;
  attention: BandedValue;
  emotional_stability: BandedValue;
  neuro_risk: BandedValue;
  seizure_risk: BandedValue;
  decline_risk: BandedValue;
}

// ─── Derived Metrics ─────────────────────────────────────────────────────────

export interface DerivedMetrics {
  stability: BandedValue;
  deviation: BandedValue;
  recovery_rate: BandedValue;
  variability_signature: BandedValue;
}

// ─── Temporal Trajectory ─────────────────────────────────────────────────────

export interface TemporalTrajectory {
  trajectory_direction: TrajectoryDirection;
  drift_score: BandedValue;
  instability_index: BandedValue;
  recovery_rate: BandedValue;
}

// ─── Trust & Confidence ──────────────────────────────────────────────────────

export interface TrustLayer {
  confidence: BandedValue;
  modality_agreement: BandedValue;
  signal_quality: BandedValue;
}

// ─── Module Contribution ─────────────────────────────────────────────────────

export interface ModuleContribution {
  module: NCEModuleId;
  status: ContributionStatus;
  weight: number;
  summary: string;
  riskScore?: number;
}

// ─── Contradiction ───────────────────────────────────────────────────────────

export interface Contradiction {
  id: string;
  moduleA: NCEModuleId;
  moduleB: NCEModuleId;
  dimension: string;
  description: string;
  severity: ContradictionSeverity;
}

// ─── Recommendation ──────────────────────────────────────────────────────────

export interface NCERecommendation {
  id: string;
  source: NCEModuleId;
  priority: number;
  text: string;
  category: 'clinical' | 'lifestyle' | 'monitoring' | 'calibration' | 'data_quality';
}

// ─── Reasoning Trace ─────────────────────────────────────────────────────────

export interface ReasoningTrace {
  step: number;
  module: NCEModuleId | 'engine';
  action: string;
  detail: string;
  timestamp: string;
}

// ─── Health Signal Output (Adapter format) ───────────────────────────────────

export interface NCEHealthSignalOutput {
  neuro_signals: {
    fatigue_signal: number;
    attention_signal: number;
    cognitive_load_signal: number;
    neuro_risk_signal: number;
  };
  derived_signals: {
    stability: number;
    deviation: number;
    recovery: number;
  };
  risk_flags: string[];
  confidence: number;
}

// ─── Core Insight (Full engine output) ───────────────────────────────────────

export interface NCEInsight {
  patientId: string;
  timestamp: string;
  engineVersion: string;
  cognitiveState: CognitiveState;
  derivedMetrics: DerivedMetrics;
  temporalTrajectory: TemporalTrajectory;
  trustLayer: TrustLayer;
  coherenceScore: number;
  contradictions: Contradiction[];
  unifiedRiskLevel: RiskLevel;
  unifiedRiskScore: number;
  moduleContributions: ModuleContribution[];
  recommendations: NCERecommendation[];
  reasoning: ReasoningTrace[];
}
