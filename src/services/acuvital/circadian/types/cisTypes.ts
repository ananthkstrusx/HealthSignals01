/**
 * Circadian Integrity Score (CIS) — Type Definitions
 * HRV Normalization, CIS Components, RAI Amplification, Drift & Warning Types
 * 
 * Cross-system inputs from:
 * - Hb Intelligence (FatigueIndex)
 * - PhysioTrace (PTIState)
 * - AcuRhythm (variability, rhythm state)
 * 
 * AI Estimate – Not for Diagnostics
 */

import type { FatigueLevel } from '@/services/acuvital/hb/hbTypes';
import type { PTIReserveState } from '@/services/pti/ptiReasoningEngine';
import type { RhythmState } from '@/components/acurhythm/types';

// ═══════════════════════════════════════════════════════════════════════════════
// HRV NORMALIZATION
// ═══════════════════════════════════════════════════════════════════════════════

export type RMSSDBand = 'Excellent' | 'Good' | 'Moderate' | 'Low' | 'Very Low';

export interface NHVResult {
  /** Normalized HRV score (0–100) */
  score: number;
  /** Raw RMSSD band label */
  rmsSDBand: RMSSDBand;
  /** Raw RMSSD value in ms */
  rawRMSSD: number;
  /** Baseline used for normalization */
  baselineRMSSD: number;
  /** Whether personal baseline was used vs population fallback */
  baselineSource: 'personal' | 'population';
  /** NHV ratio (current / baseline) */
  nhvRatio: number;
  /** Recovery status label */
  recoveryStatus: 'Above Baseline' | 'Normal' | 'Mild Suppression' | 'Significant Stress' | 'Severe Suppression';
}

export interface AgeAdjustedBaseline {
  ageRange: string;
  expectedRMSSD: number;
}

// ═══════════════════════════════════════════════════════════════════════════════
// CIS COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════

export type CISStatusLabel = 'Excellent' | 'Good' | 'Moderate' | 'Poor';

export interface CISAmplitude {
  score: number;
  status: CISStatusLabel;
  /** Fatigue dampening applied (0 = none) */
  fatiguePenalty: number;
}

export interface CISStability {
  score: number;
  status: CISStatusLabel;
  /** Reserve strain penalty applied (0 = none) */
  reservePenalty: number;
  /** Rhythm variability modifier applied */
  rhythmModifier: number;
}

export interface CISPhase {
  score: number;
  status: CISStatusLabel;
}

export interface CISComponents {
  amplitude: CISAmplitude;
  stability: CISStability;
  phase: CISPhase;
}

export interface CISResult {
  /** Overall CIS score (0–100) */
  score: number;
  /** Status label */
  status: CISStatusLabel;
  /** Sub-score breakdown */
  components: CISComponents;
  /** Weights used */
  weights: { amplitude: number; stability: number; phase: number };
  /** Cross-system modifiers summary */
  crossSystemModifiers: CrossSystemModifiers;
}

// ═══════════════════════════════════════════════════════════════════════════════
// CROSS-SYSTEM MODIFIERS
// ═══════════════════════════════════════════════════════════════════════════════

export interface CrossSystemInput {
  /** From Hb Intelligence FatigueIndex */
  fatigueClassification?: FatigueLevel;
  /** From PhysioTrace PTIState */
  reserveState?: PTIReserveState;
  /** From PhysioTrace PTIState */
  adaptationEffort?: 'low' | 'moderate' | 'high';
  /** From AcuRhythm variabilityScore (0–1) */
  rhythmVariability?: number;
  /** From AcuRhythm trendStability (0–1) */
  rhythmTrendStability?: number;
  /** From AcuRhythm rhythmState */
  rhythmState?: RhythmState;
}

export interface CrossSystemModifiers {
  fatigueImpact: 'None' | 'Mild' | 'Significant';
  rhythmQuality: 'Stable' | 'Variable' | 'Unstable';
  reserveStatus: 'Adequate' | 'Strained' | 'Depleting';
}

// ═══════════════════════════════════════════════════════════════════════════════
// RAI AMPLIFICATION
// ═══════════════════════════════════════════════════════════════════════════════

export interface RAIAmplificationResult {
  /** Base risk score (0–1) */
  baseRisk: number;
  /** CIS-amplified RAI */
  amplifiedRAI: number;
  /** Circadian disruption factor (0–1) */
  circadianDisruption: number;
  /** Fatigue amplifier μ */
  fatigueAmplifier: number;
  /** Rhythm penalty ρ */
  rhythmPenalty: number;
  /** Lambda used */
  lambda: number;
  /** Breakdown of what drove the amplification */
  drivers: string[];
}

// ═══════════════════════════════════════════════════════════════════════════════
// DRIFT & WARNING CUES
// ═══════════════════════════════════════════════════════════════════════════════

export type DriftSeverity = 'early' | 'moderate' | 'high';

export interface DriftAlert {
  severity: DriftSeverity;
  message: string;
  metric: string;
  timestamp: string;
  /** Whether this is a cross-system compound alert */
  isCompound: boolean;
}

export type WarningCueLevel = 'early' | 'moderate' | 'high';

export interface WarningCue {
  level: WarningCueLevel;
  message: string;
  relatedMetrics: string[];
}

// ═══════════════════════════════════════════════════════════════════════════════
// CIS ENGINE INPUT
// ═══════════════════════════════════════════════════════════════════════════════

export interface CISInput {
  /** Day HR values */
  dayHRValues: number[];
  /** Night HR values */
  nightHRValues: number[];
  /** Day HRV (RMSSD) values */
  dayHRVValues: number[];
  /** Night HRV (RMSSD) values */
  nightHRVValues: number[];
  /** Historical HRV readings for stability (7–14 days) */
  hrvHistory: number[];
  /** Historical HR readings for stability */
  hrHistory: number[];
  /** Timestamps of peak HR values for phase alignment */
  peakHRTimestamps?: number[];
  /** Timestamps of peak HRV values */
  peakHRVTimestamps?: number[];
  /** Optional cross-system inputs */
  crossSystem?: CrossSystemInput;
}

export interface DriftInput {
  /** NHV history (last 7+ days) */
  nhvHistory: number[];
  /** CIS history (last 14+ days) */
  cisHistory: number[];
  /** Current NHV score */
  currentNHV: number;
  /** Current CIS score */
  currentCIS: number;
  /** Night HR (for recovery failure detection) */
  nightHR?: number;
  /** Resting HR baseline */
  restingHRBaseline?: number;
  /** Cross-system data */
  crossSystem?: CrossSystemInput;
}
