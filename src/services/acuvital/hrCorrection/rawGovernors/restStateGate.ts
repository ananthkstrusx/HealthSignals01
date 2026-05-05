/**
 * Rest State Gate
 * id: spectrasense.hr.rest_state_gate
 * 
 * Role: System gating (pre-estimation)
 * Applies to: [HR]
 * 
 * Rule:
 *   require:
 *     - motion_score < low_threshold (0.2)
 *     - facial_tension_score < low_threshold (0.15)
 *     - rr_variance < threshold (4.0)
 *     - hr_slope < 1_bpm_per_10s
 * 
 * on_violation:
 *   - suppress_hr
 * 
 * log_reason: rest_state_not_confirmed
 */

import { RAW_GOVERNOR_IDS, RAW_LOG_REASONS } from './types';

// ════════════════════════════════════════════════════════════════════════
// THRESHOLDS
// ════════════════════════════════════════════════════════════════════════

export const REST_STATE_THRESHOLDS = {
  // Motion score threshold (much stricter than motion pregate's 0.5)
  MOTION_SCORE_LOW: 0.2,
  // Facial tension threshold (from facial tension analyzer)
  FACIAL_TENSION_LOW: 0.15,
  // Respiration rate variance threshold (breaths/min standard deviation)
  RR_VARIANCE_MAX: 4.0,
  // HR slope threshold (BPM change per 10 seconds)
  HR_SLOPE_MAX: 1.0
};

// ════════════════════════════════════════════════════════════════════════
// TYPES
// ════════════════════════════════════════════════════════════════════════

export interface RestStateGateResult {
  passed: boolean;
  motionScore: number;
  motionThreshold: number;
  facialTensionScore: number;
  facialTensionThreshold: number;
  rrVariance: number;
  rrVarianceThreshold: number;
  hrSlope: number;
  hrSlopeThreshold: number;
  violations: string[];
  reason: string;
  logReason: string;
}

// ════════════════════════════════════════════════════════════════════════
// MAIN GATE FUNCTION
// ════════════════════════════════════════════════════════════════════════

/**
 * Check if user is in a confirmed resting state.
 * All four conditions must pass for HR to be accepted.
 * 
 * @param motionScore - Current motion score (0-1)
 * @param facialTensionScore - Facial tension score from analyzer (0-1)
 * @param rrVariance - Respiration rate variance (breaths/min std dev)
 * @param hrSlope - HR slope (BPM per 10 seconds)
 */
export function checkRestStateGate(
  motionScore: number,
  facialTensionScore: number,
  rrVariance: number,
  hrSlope: number
): RestStateGateResult {
  const violations: string[] = [];
  
  // Check each condition
  if (motionScore > REST_STATE_THRESHOLDS.MOTION_SCORE_LOW) {
    violations.push(`motion_${motionScore.toFixed(2)}_>_${REST_STATE_THRESHOLDS.MOTION_SCORE_LOW}`);
  }
  
  if (facialTensionScore > REST_STATE_THRESHOLDS.FACIAL_TENSION_LOW) {
    violations.push(`facial_tension_${facialTensionScore.toFixed(2)}_>_${REST_STATE_THRESHOLDS.FACIAL_TENSION_LOW}`);
  }
  
  if (rrVariance > REST_STATE_THRESHOLDS.RR_VARIANCE_MAX) {
    violations.push(`rr_variance_${rrVariance.toFixed(2)}_>_${REST_STATE_THRESHOLDS.RR_VARIANCE_MAX}`);
  }
  
  if (hrSlope > REST_STATE_THRESHOLDS.HR_SLOPE_MAX) {
    violations.push(`hr_slope_${hrSlope.toFixed(2)}_>_${REST_STATE_THRESHOLDS.HR_SLOPE_MAX}`);
  }
  
  const passed = violations.length === 0;
  
  // Build reason string
  let reason: string;
  if (passed) {
    reason = 'All rest state conditions met';
  } else {
    reason = `Rest state violations: ${violations.join(', ')}`;
  }
  
  // Log the result
  const logIcon = passed ? '✅' : '🚫';
  console.log(`${logIcon} [${RAW_GOVERNOR_IDS.REST_STATE_GATE}] Rest state check:`, {
    motion: `${motionScore.toFixed(2)} ${motionScore <= REST_STATE_THRESHOLDS.MOTION_SCORE_LOW ? '✓' : '✗'} (< ${REST_STATE_THRESHOLDS.MOTION_SCORE_LOW})`,
    facialTension: `${facialTensionScore.toFixed(2)} ${facialTensionScore <= REST_STATE_THRESHOLDS.FACIAL_TENSION_LOW ? '✓' : '✗'} (< ${REST_STATE_THRESHOLDS.FACIAL_TENSION_LOW})`,
    rrVariance: `${rrVariance.toFixed(2)} ${rrVariance <= REST_STATE_THRESHOLDS.RR_VARIANCE_MAX ? '✓' : '✗'} (< ${REST_STATE_THRESHOLDS.RR_VARIANCE_MAX})`,
    hrSlope: `${hrSlope.toFixed(2)} ${hrSlope <= REST_STATE_THRESHOLDS.HR_SLOPE_MAX ? '✓' : '✗'} (< ${REST_STATE_THRESHOLDS.HR_SLOPE_MAX} bpm/10s)`,
    passed,
    violations: violations.length > 0 ? violations : 'none'
  });
  
  return {
    passed,
    motionScore,
    motionThreshold: REST_STATE_THRESHOLDS.MOTION_SCORE_LOW,
    facialTensionScore,
    facialTensionThreshold: REST_STATE_THRESHOLDS.FACIAL_TENSION_LOW,
    rrVariance,
    rrVarianceThreshold: REST_STATE_THRESHOLDS.RR_VARIANCE_MAX,
    hrSlope,
    hrSlopeThreshold: REST_STATE_THRESHOLDS.HR_SLOPE_MAX,
    violations,
    reason,
    logReason: passed ? RAW_LOG_REASONS.REST_STATE_CONFIRMED : RAW_LOG_REASONS.REST_STATE_NOT_CONFIRMED
  };
}

/**
 * Quick check if rest state is valid (returns boolean only).
 */
export function isRestStateValid(
  motionScore: number,
  facialTensionScore: number,
  rrVariance: number,
  hrSlope: number
): boolean {
  return (
    motionScore <= REST_STATE_THRESHOLDS.MOTION_SCORE_LOW &&
    facialTensionScore <= REST_STATE_THRESHOLDS.FACIAL_TENSION_LOW &&
    rrVariance <= REST_STATE_THRESHOLDS.RR_VARIANCE_MAX &&
    hrSlope <= REST_STATE_THRESHOLDS.HR_SLOPE_MAX
  );
}
