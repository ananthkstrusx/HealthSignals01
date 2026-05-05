/**
 * Respiratory Risk Cue System - Type Definitions
 * 
 * GOVERNANCE GUARDRAILS:
 * - NO disease labels (pulmonary disease, COPD, etc.) allowed in inference
 * - NO probability-of-disease outputs
 * - NO binary classification
 * - All outputs are RISK CUES only (contextual, non-diagnostic)
 * - Respiratory cues NEVER independently generate neuro risk cues
 */

// ═══════════════════════════════════════════════════════════════════════════
// RESPIRATORY RISK CUE TYPES (Non-Diagnostic, Contextual)
// ═══════════════════════════════════════════════════════════════════════════

export interface RespiratoryRiskCue {
  /** Continuous score 0-100 (NOT a probability) */
  score: number;
  
  /** Confidence value capped by session count and signal quality */
  confidence: number;
  
  /** Whether this is session-based or longitudinal */
  cueType: 'session' | 'longitudinal';
  
  /** Explanation of contributing factors */
  explanation: RespiratoryRiskCueExplanation;
  
  /** Timestamp of computation */
  computedAt: string;
  
  /** Session count used in confidence calculation */
  sessionCount: number;
}

export interface RespiratoryRiskCueExplanation {
  /** Top contributing features */
  topContributors: RespiratoryFeatureContribution[];
  
  /** Confidence rationale */
  confidenceRationale: string;
  
  /** Whether longitudinal strengthening applied */
  longitudinalStrengthening: boolean;
  
  /** Deviation from personal baseline (if available) */
  baselineDeviation?: number;
  
  /** Signal quality context */
  signalQualityContext: string;
}

export interface RespiratoryFeatureContribution {
  /** Feature name */
  feature: string;
  
  /** Direction of contribution */
  direction: 'increase' | 'decrease' | 'neutral';
  
  /** Contribution magnitude (0-1) */
  magnitude: number;
  
  /** Source of the contribution */
  source: 'respiratory' | 'cardiopulmonary' | 'autonomic';
}

// ═══════════════════════════════════════════════════════════════════════════
// RESPIRATORY RISK CUE OUTPUT
// ═══════════════════════════════════════════════════════════════════════════

export interface RespiratoryRiskCueOutput {
  /** Respiratory Stability Risk Cue - breathing pattern regularity */
  respiratoryStabilityRiskCue: RespiratoryRiskCue;
  
  /** Autonomic Flexibility Risk Cue - breathing/heart adaptation */
  autonomicFlexibilityRiskCue: RespiratoryRiskCue;
  
  /** Respiratory Stress Load Risk Cue - stress-associated patterns */
  respiratoryStressLoadRiskCue: RespiratoryRiskCue;
  
  /** Physiological Resilience Risk Cue - recovery patterns */
  physiologicalResilienceRiskCue: RespiratoryRiskCue;
  
  /** Global Respiratory Risk Cue - composite summary */
  globalRespiratoryRiskCue: RespiratoryRiskCue;
  
  /** Overall confidence in respiratory cues */
  overallConfidence: number;
  
  /** Reason if output is suppressed */
  suppressionReason?: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// RESPIRATORY LONGITUDINAL STATE (for Twinsphere)
// ═══════════════════════════════════════════════════════════════════════════

export interface RespiratoryLongitudinalState {
  /** Personal respiratory baseline (learned after 5-10 sessions) */
  respiratoryBaseline: RespiratoryBaseline | null;
  
  /** Session count for respiratory tracking */
  sessionCount: number;
  
  /** Last session date */
  lastSessionDate: string | null;
  
  /** Respiratory trend direction */
  trendDirection: 'improving' | 'stable' | 'declining' | 'insufficient_data';
  
  /** Confidence in trend */
  trendConfidence: number;
}

export interface RespiratoryBaseline {
  /** Average respiratory stability score */
  avgRespStability: number;
  
  /** Average cardiopulmonary coherence */
  avgCardiopulmonaryCoherence: number;
  
  /** Average effort index */
  avgEffortIndex: number;
  
  /** Average breath variability */
  avgBreathVariability: number;
  
  /** Average rhythm stability */
  avgRhythmStability: number;
  
  /** Sessions used to compute baseline */
  sessionCountAtBaseline: number;
  
  /** Baseline confidence */
  baselineConfidence: number;
  
  /** When baseline was computed */
  baselineComputedAt: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// CONFIDENCE RULES FOR RESPIRATORY CUES
// ═══════════════════════════════════════════════════════════════════════════

export const RESPIRATORY_CONFIDENCE_RULES = {
  /** Confidence starts low for single-session inference */
  minInitialConfidence: 0.15,
  
  /** Maximum confidence with single session */
  maxSingleSessionConfidence: 0.30,
  
  /** Sessions required for baseline */
  sessionsForBaseline: 5,
  
  /** Maximum confidence with baseline */
  maxWithBaseline: 0.65,
  
  /** Maximum confidence with longitudinal evidence */
  maxWithLongitudinal: 0.80,
} as const;

// ═══════════════════════════════════════════════════════════════════════════
// UI TOOLTIP DEFINITIONS
// ═══════════════════════════════════════════════════════════════════════════

export const RESPIRATORY_CUE_TOOLTIPS = {
  respiratoryStability: "Reflects how regular and consistent your breathing pattern is over time. Irregular breathing may indicate reduced physiological stability or transient stress effects.",
  autonomicFlexibility: "Indicates how well breathing and heart rhythm adapt together over time, helping reinforce or discount neuro and cognitive signals.",
  respiratoryStressLoad: "Captures breathing patterns commonly associated with physical or mental stress and helps contextualize changes seen in facial or pulse signals.",
  physiologicalResilience: "Measures how quickly breathing and pulse patterns return to baseline over time, supporting interpretation of long-term trends.",
  globalRespiratory: "A longitudinal summary of respiratory patterns that helps contextualize other risk cues over time.",
} as const;

export const RESPIRATORY_SECTION_HELPER = "These risk cues are derived from natural breathing observed during the scan and learned over time in your Twinsphere digital twin.";
