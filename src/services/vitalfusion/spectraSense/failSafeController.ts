/**
 * SpectraSense 2.0 - Fail-Safe Controller
 * 
 * Handles safe suppression when estimation rules fail.
 * Provides clear, actionable messages instead of incorrect values.
 */

import { FailSafeOutput, FailureReason } from './pefRegistry';
import { secureLog } from '@/utils/secureLogger';

// ============================================================================
// FAIL-SAFE MESSAGES
// ============================================================================

const FAIL_SAFE_MESSAGES: Record<FailureReason, string> = {
  BASELINE_MISSING: 'Lab baseline required for this estimate',
  BASELINE_STALE: 'Please recalibrate with recent lab values',
  PERFUSION_FAILED: 'Insufficient tissue perfusion for estimation',
  CONSISTENCY_FAILED: 'Signal consistency check failed - please rescan',
  SQI_FAILED: 'Signal quality too low - ensure proper face positioning',
  HYDRATION_GATE_FAILED: 'Hydration gate failed - unable to estimate electrolytes',
  SIGNAL_QUALITY_LOW: 'Signal quality insufficient for reliable estimation',
};

const FAIL_SAFE_GUIDANCE: Record<FailureReason, string> = {
  BASELINE_MISSING: 'Upload recent lab results or complete calibration wizard',
  BASELINE_STALE: 'Your baseline is outdated. Update with recent lab values for accuracy',
  PERFUSION_FAILED: 'Try warming your hands and ensure good lighting',
  CONSISTENCY_FAILED: 'Hold still and try scanning again in stable lighting',
  SQI_FAILED: 'Move to better lighting and position face in the center of frame',
  HYDRATION_GATE_FAILED: 'Drink water and wait 15 minutes before rescanning',
  SIGNAL_QUALITY_LOW: 'Ensure stable lighting and minimize movement during scan',
};

// ============================================================================
// FAIL-SAFE HANDLER
// ============================================================================

/**
 * Handle a fail-safe condition
 */
export function handleFailSafe(
  parameter: string,
  reason: FailureReason,
  additionalContext?: Record<string, unknown>
): FailSafeOutput {
  const message = FAIL_SAFE_MESSAGES[reason] || 'Unable to estimate - please retry';
  
  secureLog.log(`⚠️ FailSafe triggered for ${parameter}:`, {
    reason,
    message,
    context: additionalContext,
  });
  
  return {
    tier: 3,
    value: null,
    riskBand: null,
    suppressed: true,
    message,
    reason,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Get user-friendly guidance for a failure reason
 */
export function getFailSafeGuidance(reason: FailureReason): string {
  return FAIL_SAFE_GUIDANCE[reason] || 'Please try scanning again';
}

/**
 * Check if a fail-safe condition exists
 */
export function checkFailSafeConditions(context: {
  sqiGlobal: number;
  perfusionIndex: number;
  hydrationGatePassed: boolean;
  hasBaseline: boolean;
  isBaselineStale: boolean;
  consistencyScore?: number;
}): { shouldSuppress: boolean; reason: FailureReason | null } {
  // Priority order of checks
  
  // 1. SQI check
  if (context.sqiGlobal < 0.3) {
    return { shouldSuppress: true, reason: 'SQI_FAILED' };
  }
  
  // 2. Perfusion check
  if (context.perfusionIndex < 0.2) {
    return { shouldSuppress: true, reason: 'PERFUSION_FAILED' };
  }
  
  // 3. Consistency check
  if (context.consistencyScore !== undefined && context.consistencyScore < 0.4) {
    return { shouldSuppress: true, reason: 'CONSISTENCY_FAILED' };
  }
  
  // 4. Hydration gate for electrolytes
  if (!context.hydrationGatePassed) {
    return { shouldSuppress: true, reason: 'HYDRATION_GATE_FAILED' };
  }
  
  // No suppression needed
  return { shouldSuppress: false, reason: null };
}

/**
 * Determine if parameter should use fail-safe (for parameters requiring lab baseline)
 */
export function shouldUseFailSafe(
  parameter: string,
  hasLabBaseline: boolean,
  isBaselineStale: boolean
): { useFailSafe: boolean; reason: FailureReason | null } {
  const requiresLabBaseline = [
    'sodium', 'potassium', 'chloride', 'calcium', 'magnesium',
    'creatinine', 'urea', 'egfr',
    'glucose', 'hba1c', 'hemoglobin', 'cholesterol', 'bilirubin'
  ].includes(parameter.toLowerCase());
  
  // Parameters that require lab baseline for numeric output
  if (requiresLabBaseline && !hasLabBaseline) {
    return { useFailSafe: false, reason: 'BASELINE_MISSING' }; // Not fail-safe, just Tier 3
  }
  
  // Very stale baseline
  if (requiresLabBaseline && isBaselineStale) {
    return { useFailSafe: false, reason: 'BASELINE_STALE' }; // Tier 2, not suppression
  }
  
  return { useFailSafe: false, reason: null };
}

/**
 * Log fail-safe event for audit
 */
export function logFailSafeEvent(
  parameter: string,
  reason: FailureReason,
  userId?: string
): void {
  secureLog.log(`📋 FailSafe Audit: ${parameter}`, {
    reason,
    userId: userId ? '***' : 'anonymous',
    timestamp: new Date().toISOString(),
    message: FAIL_SAFE_MESSAGES[reason],
  });
}
