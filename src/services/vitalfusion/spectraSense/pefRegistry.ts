/**
 * SpectraSense 2.0 - PEF Registry
 * Proprietary Estimation Functions Type Definitions
 * 
 * THREE-TIER OUTPUT STRATEGY:
 * - Tier 1: Lab-anchored (full numeric + risk band + timestamp)
 * - Tier 1.5: Advisory (numeric + soft recalibration hint after 30 days)
 * - Tier 2: Stale baseline (numeric + warning)
 * - Tier 3: Signal-only (risk band ONLY + "Lab required" message)
 */

export type OutputTier = 1 | 1.5 | 2 | 3;

export type RiskBand = 'low' | 'normal' | 'moderate' | 'high' | 'elevated';

export type CalibrationSource = 
  | 'DIAGNOSTIC_MEASURED'   // Lab/diagnostic data
  | 'CALIBRATION_WIZARD'    // Manual calibration
  | 'HEALTH_PRESCREENING'   // Professional prescreening
  | 'NURSE_READINGS'        // Clinical nurse readings
  | 'STALE_BASELINE'        // Valid but stale baseline
  | 'SIGNAL_DERIVED';       // rPPG signal only (no lab)

/**
 * Tier 1: Lab-anchored output (freshest, highest confidence)
 */
export interface Tier1Output<T> {
  tier: 1;
  value: T;
  riskBand: RiskBand;
  confidence: number;
  source: 'DIAGNOSTIC_MEASURED' | 'CALIBRATION_WIZARD' | 'HEALTH_PRESCREENING' | 'NURSE_READINGS';
  measuredAt: string;
  baselineMeasured: string;
  isEstimate: true;
}

/**
 * Tier 1.5: Advisory output (valid but > 30 days, soft recalibration hint)
 */
export interface Tier1_5Output<T> {
  tier: 1.5;
  value: T;
  riskBand: RiskBand;
  confidence: number;
  source: 'DIAGNOSTIC_MEASURED' | 'CALIBRATION_WIZARD' | 'HEALTH_PRESCREENING' | 'NURSE_READINGS';
  measuredAt: string;
  baselineMeasured: string;
  advisory: 'Recalibrate for best accuracy';
  isEstimate: true;
}

/**
 * Tier 2: Stale baseline output (6-12 months old)
 */
export interface Tier2Output<T> {
  tier: 2;
  value: T;
  riskBand: RiskBand;
  confidence: number;
  source: 'STALE_BASELINE';
  measuredAt: string;
  baselineMeasured: string;
  warning: 'Recalibration recommended';
  daysSinceBaseline: number;
  isEstimate: true;
}

/**
 * Banded range for Tier 3 outputs - provides physiological context
 */
export interface BandedRange {
  min: number;
  max: number;
  display: string;
  unit: string;
}

/**
 * Tier 3: Signal-only output (no lab baseline)
 * Now includes optional bandedRange for physiological context
 */
export interface Tier3Output {
  tier: 3;
  value: null;
  riskBand: 'low' | 'moderate' | 'high';
  bandedRange?: BandedRange | null;
  confidence: number;
  source: 'SIGNAL_DERIVED';
  assessedAt: string;
  message: 'Lab baseline required for numeric estimate';
  isEstimate: true;
}

/**
 * Unified SpectraSense output type
 */
export type SpectraSenseOutput<T> = 
  | Tier1Output<T>
  | Tier1_5Output<T>
  | Tier2Output<T>
  | Tier3Output;

/**
 * Fail-safe suppressed output
 */
export interface FailSafeOutput {
  tier: 3;
  value: null;
  riskBand: null;
  suppressed: true;
  message: string;
  reason: FailureReason;
  timestamp: string;
}

export type FailureReason = 
  | 'BASELINE_MISSING'
  | 'BASELINE_STALE'
  | 'PERFUSION_FAILED'
  | 'CONSISTENCY_FAILED'
  | 'SQI_FAILED'
  | 'HYDRATION_GATE_FAILED'
  | 'SIGNAL_QUALITY_LOW';

/**
 * Baseline metadata for validity tracking
 */
export interface BaselineMetadata {
  value: number;
  measuredAt: string;
  source: CalibrationSource;
  validityStatus: 'valid' | 'advisory' | 'stale' | 'missing';
  validUntil: string;
  daysSinceBaseline: number;
  showRecalibrationHint: boolean;
  isDiabeticWindow?: boolean;
}

/**
 * Parameter validity windows (in days)
 */
export interface ValidityWindows {
  diabetic: number;
  nonDiabetic: number;
}

/**
 * PEF input context
 */
export interface PEFContext {
  userId: string;
  isDiabetic: boolean;
  hasLabBaseline: boolean;
  baselineAge: number | null;
  baselineValue: number | null;
  baselineSource: CalibrationSource | null;
  timestamp: string;
}

/**
 * PEF preconditions
 */
export interface PEFPreconditions {
  sqiValid: boolean;
  motionLow: boolean;
  perfusionValid: boolean;
  signalDuration: number;
  hydrationGatePassed: boolean;
}
