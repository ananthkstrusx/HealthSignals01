/**
 * 🔒 SpectraSense Baseline Gate
 * 
 * Unified gate check for all PEF functions.
 * Prevents AI/ML estimation when baselines are missing or stale.
 * 
 * RULES:
 * - No baseline → Tier 3 (risk band only, no numeric)
 * - Stale baseline (>180 days, or >24h for diabetic glucose) → Tier 2 with warning
 * - Multi-scan calibration baseline must be VALID (≤5% variation)
 */

import { baselineCalibrationController, BaselineStatus } from './baselineCalibrationController';
import { baselineConfidenceController } from './baselineConfidenceController';
import { recalibrationGovernor } from './recalibrationGovernor';
import { secureLog } from '@/utils/secureLogger';

// ═══════════════════════════════════════════════════════════════════════════
// BASELINE GATE TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface BaselineGateResult {
  /** Whether numeric estimation is allowed */
  canEstimate: boolean;
  
  /** Whether AI/ML enhancement is allowed */
  canEnhance: boolean;
  
  /** Gate failure reason */
  reason: string | null;
  
  /** Calibration baseline status */
  baselineStatus: BaselineStatus;
  
  /** Confidence-adjusted output mode */
  outputMode: 'normal' | 'bounded' | 'suppressed';
  
  /** Days since last valid baseline */
  daysSinceBaseline: number | null;
  
  /** Whether recalibration is needed */
  needsRecalibration: boolean;
}

export interface BaselineGateInput {
  parameter: string;
  labAnchorDate: string | null;
  isDiabetic?: boolean;
  signalQuality: number;
  perfusionIndex: number;
  deviceId?: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// BASELINE VALIDITY WINDOWS
// ═══════════════════════════════════════════════════════════════════════════

const VALIDITY_WINDOWS = {
  // Standard 6-month validity (180 days)
  default: 180,
  
  // 24-hour validity for diabetic glucose
  diabeticGlucose: 1,
  
  // 90-day validity for rapidly changing parameters
  dynamic: 90,
  
  // Signal-only parameters (no validity window - always estimated)
  signalOnly: Infinity,
};

const PARAMETER_VALIDITY: Record<string, number> = {
  hr: VALIDITY_WINDOWS.default,
  bp: VALIDITY_WINDOWS.default,
  spo2: VALIDITY_WINDOWS.default,
  rr: VALIDITY_WINDOWS.default,
  glucose: VALIDITY_WINDOWS.default, // Overridden for diabetics
  hba1c: VALIDITY_WINDOWS.default,
  hemoglobin: VALIDITY_WINDOWS.default,
  cholesterol: VALIDITY_WINDOWS.default,
  sodium: VALIDITY_WINDOWS.default,
  potassium: VALIDITY_WINDOWS.default,
  creatinine: VALIDITY_WINDOWS.default,
  urea: VALIDITY_WINDOWS.default,
  egfr: VALIDITY_WINDOWS.default,
  // Signal-only (no lab anchoring possible)
  hrv: VALIDITY_WINDOWS.signalOnly,
  hydration: VALIDITY_WINDOWS.signalOnly,
};

// ═══════════════════════════════════════════════════════════════════════════
// BASELINE GATE CONTROLLER
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Check if baseline gates pass for a parameter
 * 
 * GATE LOGIC:
 * 1. Check if multi-scan calibration baseline is VALID
 * 2. Check if lab anchor is within validity window
 * 3. Check recalibration triggers
 * 4. Check confidence controller output mode
 */
export function checkBaselineGate(input: BaselineGateInput): BaselineGateResult {
  const { parameter, labAnchorDate, isDiabetic, signalQuality, perfusionIndex, deviceId } = input;
  
  // Signal-only parameters bypass gate
  if (PARAMETER_VALIDITY[parameter] === VALIDITY_WINDOWS.signalOnly) {
    return {
      canEstimate: true,
      canEnhance: true,
      reason: null,
      baselineStatus: 'VALID',
      outputMode: 'normal',
      daysSinceBaseline: null,
      needsRecalibration: false,
    };
  }
  
  // Check recalibration state
  const recalibrationState = recalibrationGovernor.getRecalibrationState(parameter);
  
  if (recalibrationState.needsRecalibration) {
    secureLog.log(`🚫 Baseline gate BLOCKED: ${parameter} - ${recalibrationState.message}`);
    return {
      canEstimate: false,
      canEnhance: false,
      reason: recalibrationState.message,
      baselineStatus: 'INVALID',
      outputMode: 'suppressed',
      daysSinceBaseline: null,
      needsRecalibration: true,
    };
  }
  
  // Check multi-scan calibration baseline
  const calibrationBaseline = baselineCalibrationController.getValidBaseline(parameter);
  const calibrationState = baselineCalibrationController.getCalibrationState(parameter);
  const baselineStatus: BaselineStatus = calibrationState?.status || 'PENDING';
  
  // Check confidence controller
  const confidenceResult = baselineConfidenceController.computeConfidence({
    signalQuality,
    perfusionIndex,
    baselineMatch: calibrationBaseline !== null ? 0.9 : 0,
    temporalConsistency: baselineStatus === 'VALID' ? 0.95 : 0.5,
    restingStateConfidence: signalQuality > 0.7 ? 0.8 : 0.5,
  });
  
  const outputMode = confidenceResult.level === 'NORMAL' ? 'normal' : 
                     confidenceResult.level === 'BOUNDED' ? 'bounded' : 'suppressed';
  
  // If lab anchor exists, check validity
  if (labAnchorDate) {
    const validityDays = getValidityWindow(parameter, isDiabetic);
    const daysSince = getDaysSince(labAnchorDate);
    
    if (daysSince <= validityDays) {
      // Valid lab anchor - full estimation allowed
      return {
        canEstimate: true,
        canEnhance: true,
        reason: null,
        baselineStatus: 'VALID',
        outputMode,
        daysSinceBaseline: daysSince,
        needsRecalibration: daysSince > validityDays * 0.8, // Advisory at 80%
      };
    } else {
      // Stale lab anchor
      return {
        canEstimate: true,
        canEnhance: false, // Disable AI enhancement for stale baselines
        reason: 'Baseline expired - recalibration recommended',
        baselineStatus: 'STALE',
        outputMode: 'bounded',
        daysSinceBaseline: daysSince,
        needsRecalibration: true,
      };
    }
  }
  
  // Check multi-scan calibration baseline (no lab anchor)
  if (calibrationBaseline !== null && baselineStatus === 'VALID') {
    return {
      canEstimate: true,
      canEnhance: outputMode === 'normal',
      reason: null,
      baselineStatus: 'VALID',
      outputMode,
      daysSinceBaseline: null,
      needsRecalibration: false,
    };
  }
  
  // No valid baseline - Tier 3 output
  secureLog.log(`🚫 Baseline gate BLOCKED: ${parameter} - No valid baseline`);
  return {
    canEstimate: false,
    canEnhance: false,
    reason: 'Lab baseline required for numeric estimate',
    baselineStatus: baselineStatus || 'PENDING',
    outputMode: 'suppressed',
    daysSinceBaseline: null,
    needsRecalibration: true,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

function getValidityWindow(parameter: string, isDiabetic?: boolean): number {
  if (parameter === 'glucose' && isDiabetic) {
    return VALIDITY_WINDOWS.diabeticGlucose;
  }
  return PARAMETER_VALIDITY[parameter] || VALIDITY_WINDOWS.default;
}

function getDaysSince(isoDate: string): number {
  const date = new Date(isoDate);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Create a Tier 3 output for when baseline gate fails
 */
export function createTier3Output<T>(
  parameter: string,
  riskBand: 'low' | 'moderate' | 'high',
  confidence: number
): {
  tier: 3;
  value: null;
  riskBand: typeof riskBand;
  confidence: number;
  source: 'SIGNAL_DERIVED';
  assessedAt: string;
  message: string;
  isEstimate: true;
} {
  return {
    tier: 3,
    value: null,
    riskBand,
    confidence,
    source: 'SIGNAL_DERIVED',
    assessedAt: new Date().toISOString(),
    message: 'Lab baseline required for numeric estimate',
    isEstimate: true,
  };
}
