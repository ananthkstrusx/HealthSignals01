/**
 * Neuro & Cognitive Risk Cue System - Type Definitions
 * 
 * GOVERNANCE GUARDRAILS:
 * - NO disease labels (Alzheimer's, Parkinson's, etc.) allowed in inference
 * - NO probability-of-disease outputs
 * - NO binary classification
 * - NO time-to-diagnosis prediction
 * - All outputs are RISK CUES only
 */

// ═══════════════════════════════════════════════════════════════════════════
// RISK CUE TYPES (Non-Diagnostic)
// ═══════════════════════════════════════════════════════════════════════════

export interface NeuroRiskCue {
  /** Continuous score 0-100 (NOT a probability) */
  score: number;
  
  /** Confidence value capped by session count and signal quality */
  confidence: number;
  
  /** Whether this is session-based or longitudinal */
  cueType: 'session' | 'longitudinal';
  
  /** Explanation of contributing factors */
  explanation: RiskCueExplanation;
  
  /** Timestamp of computation */
  computedAt: string;
  
  /** Session count used in confidence calculation */
  sessionCount: number;
}

export interface RiskCueExplanation {
  /** Top contributing features */
  topContributors: FeatureContribution[];
  
  /** Confidence rationale */
  confidenceRationale: string;
  
  /** Whether longitudinal strengthening applied */
  longitudinalStrengthening: boolean;
  
  /** Deviation from personal baseline (if available) */
  baselineDeviation?: number;
  
  /** Signal quality context */
  signalQualityContext: string;
}

export interface FeatureContribution {
  /** Feature name */
  feature: string;
  
  /** Direction of contribution */
  direction: 'increase' | 'decrease' | 'neutral';
  
  /** Contribution magnitude (0-1) */
  magnitude: number;
  
  /** Source: video or rPPG */
  source: 'facial_video' | 'rppg' | 'fusion';
}

// ═══════════════════════════════════════════════════════════════════════════
// MODULAR SYSTEM INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

/** Module 1: Facial Video Feature Extraction */
export interface FacialVideoFeatures {
  // Eye metrics
  blinkRate: number;
  blinkVariability: number;
  eyeOpenness: number;
  pupilDiameter: number;
  saccadeVelocity: number;
  
  // Facial dynamics
  facialAsymmetry: number;
  microExpressionIntensity: number;
  expressionVariability: number;
  
  // Motor indicators
  tremor: number;
  motorFluidity: number;
  
  // Quality metrics
  faceDetectionConfidence: number;
  illuminationQuality: number;
  
  /** Data source validation */
  dataSource: 'real_video' | 'insufficient_data';
}

/** Module 2: rPPG Context Extraction */
export interface RPPGContext {
  // Heart rate variability
  hrvRmssd: number;
  hrvLfHf: number;
  hrvSdnn: number;
  
  // Autonomic balance
  autonomicBalance: number;
  sympatheticTone: number;
  parasympatheticTone: number;
  
  // Signal quality
  snr: number;
  signalStability: number;
  
  /** Data source validation */
  dataSource: 'real_rppg' | 'insufficient_data';
}

/** Module 3: Risk Cue Engine Output */
export interface NeuroRiskCueOutput {
  // Primary risk cues (non-diagnostic)
  parkinsonianMotorRiskCue: NeuroRiskCue;
  alzheimerTypeCognitiveRiskCue: NeuroRiskCue;
  dementiaSpectrumBehavioralRiskCue: NeuroRiskCue;
  globalNeurodegenerativeRiskCue: NeuroRiskCue;
  
  // NEW: Camera-based fall risk cue (predictive screening)
  neuroFallRiskCue?: import('../neuroFallRiskCues/types').NeuroFallRiskCue;
  
  // Performance indicators (these are state, not risk)
  cognitiveLoadIndicator: number;
  alertnessIndicator: number;
  fatigueIndicator: number;
  
  // Overall quality
  overallConfidence: number;
  suppressionReason?: string;
}

/** Module 4: Longitudinal Learning State */
export interface LongitudinalState {
  // Personal baselines (learned after 5-10 sessions)
  personalBaseline: PersonalBaseline | null;
  
  // Session history
  sessionCount: number;
  lastSessionDate: string | null;
  
  // Trend analysis
  trendDirection: 'improving' | 'stable' | 'declining' | 'insufficient_data';
  trendConfidence: number;
  
  // Deviation metrics
  currentDeviation: MultivariateDelta | null;
  deviationPersistence: number; // 0-1, how long deviation has persisted
}

export interface PersonalBaseline {
  // Facial video baselines
  avgBlinkRate: number;
  avgBlinkVariability: number;
  avgEyeOpenness: number;
  avgFacialAsymmetry: number;
  avgTremor: number;
  
  // rPPG baselines
  avgHrvRmssd: number;
  avgHrvLfHf: number;
  avgAutonomicBalance: number;
  
  // Baseline quality
  sessionCountAtBaseline: number;
  baselineConfidence: number;
  baselineComputedAt: string;
}

export interface MultivariateDelta {
  // How far current session is from baseline
  facialVideoDistance: number;
  rppgDistance: number;
  fusedDistance: number;
  
  // Which features are most deviant
  deviatingFeatures: string[];
  
  // Statistical significance
  zScore: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// GOVERNANCE GUARDRAILS - RUNTIME VALIDATION
// ═══════════════════════════════════════════════════════════════════════════

/** Forbidden terms that must never appear in outputs */
export const FORBIDDEN_DISEASE_LABELS = [
  'alzheimer',
  'parkinson',
  'dementia',
  'diagnosis',
  'diagnosed',
  'probability',
  'disease',
  'disorder',
  'condition',
  'time-to-diagnosis',
  'prognosis',
] as const;

/** Validate that output contains no forbidden terms */
export function validateNoDiseaseLabelsPure(text: string): boolean {
  const lowerText = text.toLowerCase();
  return !FORBIDDEN_DISEASE_LABELS.some(term => lowerText.includes(term));
}

/** Confidence calculation rules */
export interface ConfidenceRules {
  // Confidence starts low for single-session inference
  minInitialConfidence: 0.15;
  
  // Maximum confidence with single session
  maxSingleSessionConfidence: 0.35;
  
  // Sessions required for baseline
  sessionsForBaseline: 5;
  
  // Maximum confidence with baseline
  maxWithBaseline: 0.70;
  
  // Maximum confidence with longitudinal evidence
  maxWithLongitudinal: 0.85;
}

export const CONFIDENCE_RULES: ConfidenceRules = {
  minInitialConfidence: 0.15,
  maxSingleSessionConfidence: 0.35,
  sessionsForBaseline: 5,
  maxWithBaseline: 0.70,
  maxWithLongitudinal: 0.85,
};

// ═══════════════════════════════════════════════════════════════════════════
// CIRCADIAN CONTEXT INTEGRATION (Re-exported for convenience)
// ═══════════════════════════════════════════════════════════════════════════

export type { TimeOfDayBin, CircadianSessionContext, CircadianConsistencyContext } from '../circadianContext/types';
