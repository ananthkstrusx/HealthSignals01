/**
 * AcuVital One — Hemoglobin Risk & Fatigue Intelligence Types
 * 
 * All outputs comply with No-Point-Estimate policy:
 * every numeric result is expressed as a value band (min/max range).
 * 
 * AI Estimate – Not for Diagnostics
 */

// ============================================================================
// CLASSIFICATIONS
// ============================================================================

export type HbRiskLevel = 'Normal' | 'Borderline' | 'LikelyLow';
export type HbTrendDirection = 'Stable' | 'Declining' | 'Improving' | 'InsufficientData';
export type FatigueLevel = 'Low' | 'Moderate' | 'High';
export type StressLoadLevel = 'Low' | 'Moderate' | 'High';
export type RecoveryEfficiency = 'Efficient' | 'Delayed' | 'Impaired';
export type HbAlertSeverity = 'info' | 'warning' | 'critical';

// ============================================================================
// VALUE BAND (No-Point-Estimate compliant)
// ============================================================================

export interface BandedValue {
  classification: string;
  value: number;           // internal soft estimate (never shown to user)
  valueRange: { min: number; max: number };
  displayRange: string;    // e.g. "12.4–13.8 g/dL"
  confidence: number;      // 0-1
}

// ============================================================================
// FEATURE VECTORS
// ============================================================================

export interface HbOpticalFeatures {
  acDcRatioR: number;
  acDcRatioG: number;
  rGAbsorptionRatio: number;
  pulseAmplitudeVariance: number;
  pulseWidth: number;
  riseTime: number;
  areaUnderPulse: number;
  dicroticNotchDepth: number;
}

export interface HbPerfusionFeatures {
  perfusionIndex: number;
  pulseVariability: number;
  peripheralStability: number;
}

export interface HbCardioRespiratoryFeatures {
  rsaStrength: number;       // Respiratory sinus arrhythmia
  hrRrCouplingStrength: number;
  breathToPulseRatio: number;
}

export interface HbHrvFeatures {
  rmssd: number;
  sdnn: number;
  lfHfRatio: number;
}

export interface HbRecoveryFeatures {
  overnightRecoverySlope: number;
  restlessnessIndex: number;
  sleepEfficiencyProxy: number;
}

export interface HbFeatureVector {
  optical: HbOpticalFeatures;
  perfusion: HbPerfusionFeatures;
  cardioRespiratory: HbCardioRespiratoryFeatures;
  hrv: HbHrvFeatures;
  recovery: HbRecoveryFeatures;
  timestamp: string;
}

// ============================================================================
// FUSION OUTPUT
// ============================================================================

export interface HbFusedFeatureVector {
  normalizedFeatures: number[];
  normalizationMethod: 'personal' | 'population';
  temporalWindow: 'short' | 'daily' | 'multiDay';
  featureCount: number;
}

// ============================================================================
// MODEL OUTPUTS (all banded)
// ============================================================================

export interface HbProxyEstimate extends BandedValue {
  classification: HbRiskLevel;
  unit: string;
  calibrated: boolean;
}

export interface HbRiskClassification {
  level: HbRiskLevel;
  hbBand: BandedValue;
  demographicAdjusted: boolean;
  boundaryThresholds: {
    normalMin: number;
    borderlineMin: number;
    likelyLowMax: number;
  };
}

export interface FatigueIndexResult extends BandedValue {
  classification: FatigueLevel;
  components: {
    hrvContribution: number;
    recoveryContribution: number;
    perfusionContribution: number;
    respiratoryContribution: number;
  };
}

// ============================================================================
// TREND OUTPUT (with delta band)
// ============================================================================

export interface HbTrendResult {
  direction: HbTrendDirection;
  deltaBand: { min: number; max: number };
  deltaDisplay: string;       // e.g. "Δ -0.3 to +0.1 g/dL"
  scanCount: number;
  ewmaValue: number;
  confidence: number;
}

// ============================================================================
// PERSONALIZATION
// ============================================================================

export interface HbBaseline {
  median: number;
  iqrRange: { min: number; max: number };
  displayRange: string;
  scanCount: number;
  established: boolean;       // true after ≥7 scans
  lastUpdated: string;
}

export interface HbDeviationResult {
  deviationDetected: boolean;
  deviationMagnitude: number;
  direction: 'above' | 'below' | 'none';
  baselineRange: { min: number; max: number };
}

// ============================================================================
// STRESS & COMPENSATION
// ============================================================================

export interface HbStressLoadResult extends BandedValue {
  classification: StressLoadLevel;
  compensationPhaseDetected: boolean;
  contributingFactors: string[];
}

export interface HbRecoveryEfficiencyResult extends BandedValue {
  classification: RecoveryEfficiency;
}

// ============================================================================
// RISK ENGINE OUTPUT
// ============================================================================

export interface HbRiskAssessment {
  riskLevel: HbRiskLevel;
  riskTrajectory: HbTrendDirection;
  riskCase: 'fatigue_hb_decline' | 'fatigue_stress_compensation' | 'chronic_decline' | 'none';
  hbBand: BandedValue;
  confidence: number;
}

// ============================================================================
// ALERTS
// ============================================================================

export interface HbAlert {
  severity: HbAlertSeverity;
  title: string;
  reasoning: string;
  triggeringBands: Record<string, string>;  // metric → displayRange
  suggestedActions: string[];
  timestamp: string;
}

// ============================================================================
// UNIFIED INTELLIGENCE RESULT
// ============================================================================

export interface HbIntelligenceResult {
  // Primary outputs
  riskClassification: HbRiskClassification;
  fatigueIndex: FatigueIndexResult;
  trend: HbTrendResult;
  
  // Secondary outputs
  stressLoad: HbStressLoadResult;
  recoveryEfficiency: HbRecoveryEfficiencyResult;
  
  // Personalization
  baseline: HbBaseline;
  deviation: HbDeviationResult;
  
  // Risk assessment
  riskAssessment: HbRiskAssessment;
  
  // Alerts
  alerts: HbAlert[];
  
  // Metadata
  featureVector: HbFeatureVector;
  pipelineVersion: string;
  timestamp: string;
}
