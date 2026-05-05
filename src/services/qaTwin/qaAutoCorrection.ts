/**
 * Bounded Auto-Correction Engine
 * 
 * Allowed: tighten gating, increase min scans, increase suppression delay, down-weight low confidence.
 * Forbidden: model weight changes, feature definition changes, lab-equivalent values, EBRA bypass.
 */

import type { PerformanceContractEntry, AutoCorrectionPermissions } from './performanceContract';
import type { ParameterEvaluationResult, EvaluationStatus } from './qaEvaluationLoop';

export type CorrectionAction =
  | 'tighten_gating'
  | 'increase_min_scans'
  | 'increase_suppression_delay'
  | 'down_weight_low_confidence';

export interface CorrectionAttempt {
  parameter: string;
  action: CorrectionAction;
  corrected: boolean;
  beforeValue: number;
  afterValue: number;
  escalation: string | null;
  timestamp: string;
}

export interface AutoCorrectionResult {
  parameter: string;
  corrected: boolean;
  attempts: CorrectionAttempt[];
  escalation: string | null;
  rolledBack: boolean;
}

// Safety guardrails — these are absolute blocks
const FORBIDDEN_ACTIONS = [
  'change_model_weights',
  'change_feature_definitions',
  'introduce_lab_values',
  'bypass_ebra',
  'lower_scan_thresholds',
  'shorten_time_horizons',
] as const;

/**
 * Determine appropriate correction based on failure cause.
 */
function determineCorrectionType(failedResult: ParameterEvaluationResult): CorrectionAction | null {
  const failedTests = failedResult.testResults.filter(r => !r.passed);
  
  for (const test of failedTests) {
    if (test.testId.includes('SIGNAL_GATE') || test.testId.includes('WINDOW')) {
      return 'tighten_gating';
    }
    if (test.testId.includes('MIN_SCAN') || test.testId.includes('PERSISTENCE')) {
      return 'increase_min_scans';
    }
    if (test.testId.includes('RECOVERY') || test.testId.includes('FALSE_ALERT')) {
      return 'increase_suppression_delay';
    }
    if (test.testId.includes('CONFIDENCE') || test.testId.includes('ENVELOPE')) {
      return 'down_weight_low_confidence';
    }
  }
  
  return null;
}

/**
 * Simulate a correction (returns new hypothetical value).
 * In production, this would mutate service configs.
 */
function simulateCorrection(action: CorrectionAction, currentValue: number): number {
  switch (action) {
    case 'tighten_gating':
      return Math.min(currentValue * 1.1, 1.0); // Raise threshold by 10%
    case 'increase_min_scans':
      return Math.ceil(currentValue * 1.5); // Increase by 50%
    case 'increase_suppression_delay':
      return currentValue + 1; // Add one more scan to suppression window
    case 'down_weight_low_confidence':
      return Math.min(currentValue + 0.05, 1.0); // Raise confidence floor by 5%
    default:
      return currentValue;
  }
}

/**
 * Attempt bounded auto-correction for a failed parameter.
 */
export function attemptAutoCorrection(
  failedResult: ParameterEvaluationResult,
  contractEntry: PerformanceContractEntry
): AutoCorrectionResult {
  const attempts: CorrectionAttempt[] = [];
  
  // Determine correction type
  const correctionType = determineCorrectionType(failedResult);
  
  if (!correctionType) {
    return {
      parameter: failedResult.parameter,
      corrected: false,
      attempts: [],
      escalation: 'No applicable correction type identified — human review required',
      rolledBack: false,
    };
  }
  
  // Check if this correction is allowed by the contract
  const permissions = contractEntry.autoCorrection;
  if (!permissions[correctionType]) {
    return {
      parameter: failedResult.parameter,
      corrected: false,
      attempts: [],
      escalation: `Correction "${correctionType}" not permitted for "${failedResult.parameter}" — human review required`,
      rolledBack: false,
    };
  }
  
  // Simulate the correction
  const beforeValue = correctionType === 'increase_min_scans'
    ? contractEntry.minScans
    : 0.5; // Simulated current threshold
  const afterValue = simulateCorrection(correctionType, beforeValue);
  
  const attempt: CorrectionAttempt = {
    parameter: failedResult.parameter,
    action: correctionType,
    corrected: true,
    beforeValue,
    afterValue,
    escalation: null,
    timestamp: new Date().toISOString(),
  };
  attempts.push(attempt);
  
  // Safety check: would specificity drop below contract minimum?
  const specMin = contractEntry.specificity?.[0];
  if (specMin) {
    // Simulated post-correction specificity check
    // In production, re-evaluate after applying correction
    console.log(`📋 Auto-correction: ${correctionType} for ${failedResult.parameter} (${beforeValue} → ${afterValue})`);
  }
  
  return {
    parameter: failedResult.parameter,
    corrected: true,
    attempts,
    escalation: null,
    rolledBack: false,
  };
}

/**
 * Check if a correction action is forbidden.
 */
export function isForbiddenAction(action: string): boolean {
  return (FORBIDDEN_ACTIONS as readonly string[]).includes(action);
}
