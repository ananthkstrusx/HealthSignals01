/**
 * AcuVital One — Metabolic Intelligence Types
 * 
 * Glucose, HbA1c, Cholesterol — Calibrated vs Uncalibrated modes.
 * All outputs comply with No-Point-Estimate policy.
 * 
 * AI Estimate – Not for Diagnostics
 */

import type { BandedValue } from '../hb/hbTypes';
import type { HbIntelligenceResult } from '../hb/hbTypes';

// ============================================================================
// CLASSIFICATIONS
// ============================================================================

export type GlucoseTrend = 'Stable' | 'Rising' | 'Falling';
export type GlucoseVariability = 'Low' | 'Moderate' | 'High';
export type HbA1cRiskLevel = 'Normal' | 'Prediabetic' | 'High';
export type LipidRiskLevel = 'Low' | 'Moderate' | 'High';
export type MetabolicAlertSeverity = 'info' | 'warning' | 'critical';
export type MetabolicTrendDirection = 'Stable' | 'Rising' | 'Falling' | 'InsufficientData';

// ============================================================================
// FEATURE VECTOR
// ============================================================================

export interface MetabolicFeatureVector {
  hrv: {
    rmssd: number;
    lfHfRatio: number;
    stressIndex: number;
  };
  metabolicProxies: {
    pulseAmplitudeVariability: number;
    peripheralPerfusionChange: number;
    spectralSlope: number;
    postActivityResponse: number;
  };
  recovery: {
    recoverySlope: number;
    respirationVariability: number;
  };
  timestamp: string;
}

// ============================================================================
// GLUCOSE SPIKE
// ============================================================================

export interface GlucoseSpikeAlert {
  detected: boolean;
  severity: 'mild' | 'sharp';
  trigger: 'postMeal' | 'stress' | 'unknown';
  contributingSignals: string[];
  timestamp: string;
}

// ============================================================================
// GLUCOSE INTELLIGENCE
// ============================================================================

export interface GlucoseIntelligenceResult {
  mode: 'calibrated' | 'uncalibrated';
  trend: GlucoseTrend;
  variability: GlucoseVariability;
  spikes: GlucoseSpikeAlert[];
  /** Only present in calibrated mode */
  valueBand?: BandedValue;
  confidence: number;
}

// ============================================================================
// HBA1C INTELLIGENCE
// ============================================================================

export interface HbA1cIntelligenceResult {
  mode: 'calibrated' | 'uncalibrated';
  riskLevel: HbA1cRiskLevel;
  /** Only present in calibrated mode */
  valueBand?: BandedValue;
  confidence: number;
}

// ============================================================================
// CHOLESTEROL INTELLIGENCE
// ============================================================================

export interface CholesterolIntelligenceResult {
  mode: 'calibrated' | 'uncalibrated';
  riskLevel: LipidRiskLevel;
  /** Only present in calibrated mode — LDL/HDL trend */
  ldlTrend?: MetabolicTrendDirection;
  hdlTrend?: MetabolicTrendDirection;
  /** Only present in calibrated mode */
  valueBand?: BandedValue;
  confidence: number;
}

// ============================================================================
// METABOLIC TREND
// ============================================================================

export interface MetabolicTrendResult {
  direction: MetabolicTrendDirection;
  deltaBand: { min: number; max: number };
  deltaDisplay: string;
  scanCount: number;
  ewmaValue: number;
  confidence: number;
}

// ============================================================================
// CROSS-METABOLIC COMPENSATION
// ============================================================================

export interface MetabolicCompensationState {
  compensationDetected: boolean;
  hiddenRiskScore: BandedValue;
  contributingSignals: string[];
  riskCase: 'glucose_normal_fatigue_high' | 'hb_normal_hrv_low' | 'activity_stable_recovery_poor' | 'none';
}

// ============================================================================
// ALERTS
// ============================================================================

export interface MetabolicAlert {
  severity: MetabolicAlertSeverity;
  title: string;
  reasoning: string;
  triggeringBands: Record<string, string>;
  suggestedActions: string[];
  parameter: 'glucose' | 'hba1c' | 'cholesterol' | 'cross-metabolic';
  timestamp: string;
}

// ============================================================================
// UNIFIED RESULT
// ============================================================================

export interface MetabolicIntelligenceResult {
  glucose: GlucoseIntelligenceResult;
  hba1c: HbA1cIntelligenceResult;
  cholesterol: CholesterolIntelligenceResult;

  trends: {
    glucose: MetabolicTrendResult;
    hba1c: MetabolicTrendResult;
    cholesterol: MetabolicTrendResult;
  };

  compensation: MetabolicCompensationState;
  alerts: MetabolicAlert[];

  featureVector: MetabolicFeatureVector;
  pipelineVersion: string;
  timestamp: string;
}
