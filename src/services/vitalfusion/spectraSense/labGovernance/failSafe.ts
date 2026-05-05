/**
 * Fail-Safe Controller - Governor 5: Prevent Silent Empty Cards
 * VitalFusion Lab Baseline and Risk Unification Patch v1.1.0
 * 
 * Implements the rule:
 * IF lab_baseline_resolved == false THEN:
 *   - suppress_numeric_display
 *   - suppress_risk_display (but allow signal-based risk)
 *   - show_calibration_required
 * 
 * This ensures users NEVER see empty cards - they either see:
 * 1. Numeric value + risk (when baseline exists)
 * 2. Risk band only (Tier 3, signal-based)
 * 3. Calibration required message (fail-safe)
 */

import { LabAnchoredParameter, LabBaselineState } from './types';
import { secureLog } from '@/utils/secureLogger';

/**
 * Fail-safe result
 */
export interface FailSafeResult {
  triggered: boolean;
  suppressNumeric: boolean;
  suppressRisk: boolean;
  showCalibrationRequired: boolean;
  message: string | null;
  guidance: string | null;
  reason: FailSafeReason;
}

/**
 * Reason for fail-safe trigger
 */
export type FailSafeReason = 
  | 'NO_BASELINE'
  | 'LOW_SIGNAL_QUALITY'
  | 'INVALID_VALUE'
  | 'EXPIRED_BASELINE'
  | 'NONE';

/**
 * Apply fail-safe checks for a parameter
 * Governor 5: Fail-Safe Controller
 */
export function applyFailSafe(
  parameter: LabAnchoredParameter,
  baselineState: LabBaselineState,
  signalQuality?: number,
  baselineAge?: number
): FailSafeResult {
  // Rule 1: If lab_baseline_resolved == false => suppress_numeric, show_calibration_required
  if (!baselineState.resolved) {
    secureLog.log(`🛡️ [Governor 5] FailSafe TRIGGERED for ${parameter}: No lab baseline`);
    
    return {
      triggered: true,
      suppressNumeric: true,
      suppressRisk: false, // Still allow signal-based risk (Tier 3)
      showCalibrationRequired: true,
      message: 'Lab baseline required for numeric estimate',
      guidance: 'Upload recent lab results or complete calibration wizard',
      reason: 'NO_BASELINE',
    };
  }
  
  // Rule 2: Low signal quality (SQI < 0.3)
  if (signalQuality !== undefined && signalQuality < 0.3) {
    secureLog.log(`🛡️ [Governor 5] FailSafe TRIGGERED for ${parameter}: Low signal quality (${signalQuality})`);
    
    return {
      triggered: true,
      suppressNumeric: true,
      suppressRisk: true,
      showCalibrationRequired: false,
      message: 'Signal quality insufficient for estimation',
      guidance: 'Ensure proper lighting and face positioning',
      reason: 'LOW_SIGNAL_QUALITY',
    };
  }
  
  // Rule 3: Invalid value in baseline
  if (baselineState.value === null || isNaN(baselineState.value) || baselineState.value <= 0) {
    secureLog.log(`🛡️ [Governor 5] FailSafe TRIGGERED for ${parameter}: Invalid baseline value`);
    
    return {
      triggered: true,
      suppressNumeric: true,
      suppressRisk: false,
      showCalibrationRequired: true,
      message: 'Baseline value is invalid',
      guidance: 'Please recalibrate with valid lab values',
      reason: 'INVALID_VALUE',
    };
  }
  
  // Rule 4: Severely expired baseline (> 365 days)
  if (baselineAge !== undefined && baselineAge > 365) {
    secureLog.log(`🛡️ [Governor 5] FailSafe TRIGGERED for ${parameter}: Baseline expired (${baselineAge} days)`);
    
    return {
      triggered: true,
      suppressNumeric: false, // Still show value but with warning
      suppressRisk: false,
      showCalibrationRequired: false,
      message: 'Baseline is over 1 year old',
      guidance: 'Please update with recent lab results for accurate estimates',
      reason: 'EXPIRED_BASELINE',
    };
  }
  
  // No fail-safe needed
  return {
    triggered: false,
    suppressNumeric: false,
    suppressRisk: false,
    showCalibrationRequired: false,
    message: null,
    guidance: null,
    reason: 'NONE',
  };
}

/**
 * Get fail-safe display message for UI
 */
export function getFailSafeDisplayMessage(result: FailSafeResult): {
  title: string;
  description: string;
  actionLabel: string;
} {
  switch (result.reason) {
    case 'NO_BASELINE':
      return {
        title: 'Calibration Required',
        description: 'Upload lab results to enable numeric estimates',
        actionLabel: 'Calibrate Now',
      };
    case 'LOW_SIGNAL_QUALITY':
      return {
        title: 'Poor Signal Quality',
        description: 'Position your face properly and ensure good lighting',
        actionLabel: 'Retry Scan',
      };
    case 'INVALID_VALUE':
      return {
        title: 'Recalibration Needed',
        description: 'Baseline data is invalid, please recalibrate',
        actionLabel: 'Recalibrate',
      };
    case 'EXPIRED_BASELINE':
      return {
        title: 'Update Recommended',
        description: 'Baseline is outdated, update for better accuracy',
        actionLabel: 'Update Labs',
      };
    default:
      return {
        title: 'Ready',
        description: 'System is calibrated and ready',
        actionLabel: '',
      };
  }
}

/**
 * Check if any parameter has a fail-safe condition
 */
export function hasAnyFailSafe(
  results: Map<LabAnchoredParameter, FailSafeResult>
): boolean {
  for (const [_, result] of results) {
    if (result.triggered && result.reason !== 'EXPIRED_BASELINE') {
      return true;
    }
  }
  return false;
}

/**
 * Get fail-safe summary for all parameters
 */
export function getFailSafeSummary(
  results: Map<LabAnchoredParameter, FailSafeResult>
): {
  totalTriggered: number;
  byReason: Record<FailSafeReason, LabAnchoredParameter[]>;
} {
  const byReason: Record<FailSafeReason, LabAnchoredParameter[]> = {
    NO_BASELINE: [],
    LOW_SIGNAL_QUALITY: [],
    INVALID_VALUE: [],
    EXPIRED_BASELINE: [],
    NONE: [],
  };
  
  let totalTriggered = 0;
  
  for (const [param, result] of results) {
    byReason[result.reason].push(param);
    if (result.triggered) {
      totalTriggered++;
    }
  }
  
  return { totalTriggered, byReason };
}
