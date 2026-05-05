/**
 * Rule 8: Absolute Safety Clamp (FINAL BACKSTOP)
 * id: spectrasense.raw.hr.absolute_clamp
 * 
 * Problem fixed: Extreme overestimation leaking through
 * Action: Hard clamp vs baseline (if exists)
 * 
 * Silence is always better than lying.
 */

import type { AbsoluteClampResult } from './types';
import { RAW_GOVERNOR_IDS, RAW_LOG_REASONS } from './types';

// Maximum allowed deviation from baseline
const DEFAULT_MAX_DEVIATION_BPM = 20;

// Absolute physiological limits (regardless of baseline)
const ABSOLUTE_HR_LIMITS = {
  MIN_BPM: 40,   // Below this is severe bradycardia
  MAX_BPM: 120   // Above this at rest is suspicious (use 180 for exercise)
};

/**
 * Apply final safety clamp to HR estimate
 * This is the LAST line of defense before output
 * 
 * Precondition: baseline_status === 'VALID'
 * Rule: If abs(HR_candidate - HR_baseline) > 20 → suppress
 * Principle: Silence is always better than lying
 */
export function applyAbsoluteClamp(
  hrCandidateBpm: number,
  baselineHR: number | null,
  baselineValid: boolean = false,
  maxDeviationBpm: number = DEFAULT_MAX_DEVIATION_BPM
): AbsoluteClampResult {
  const result: AbsoluteClampResult = {
    clamped: false,
    suppressed: false,
    originalHr: hrCandidateBpm,
    resultHr: hrCandidateBpm,
    baselineHr: baselineHR,
    deviation: 0,
    maxAllowedDeviation: maxDeviationBpm,
    reason: ''
  };

  // Check 1: Absolute physiological limits
  if (hrCandidateBpm < ABSOLUTE_HR_LIMITS.MIN_BPM) {
    result.suppressed = true;
    result.resultHr = null;
    result.reason = `HR ${hrCandidateBpm.toFixed(1)} bpm below absolute minimum (${ABSOLUTE_HR_LIMITS.MIN_BPM} bpm) - SUPPRESSED`;
    
    console.log(`🚫 [${RAW_GOVERNOR_IDS.ABSOLUTE_CLAMP}] ${RAW_LOG_REASONS.HR_EXCEEDS_LIMIT}:`, {
      hrCandidate: hrCandidateBpm.toFixed(1),
      limit: ABSOLUTE_HR_LIMITS.MIN_BPM,
      violation: 'below_absolute_minimum',
      action: 'SUPPRESSED'
    });
    
    return result;
  }

  if (hrCandidateBpm > ABSOLUTE_HR_LIMITS.MAX_BPM) {
    result.suppressed = true;
    result.resultHr = null;
    result.reason = `HR ${hrCandidateBpm.toFixed(1)} bpm above absolute maximum (${ABSOLUTE_HR_LIMITS.MAX_BPM} bpm) - SUPPRESSED`;
    
    console.log(`🚫 [${RAW_GOVERNOR_IDS.ABSOLUTE_CLAMP}] ${RAW_LOG_REASONS.HR_EXCEEDS_LIMIT}:`, {
      hrCandidate: hrCandidateBpm.toFixed(1),
      limit: ABSOLUTE_HR_LIMITS.MAX_BPM,
      violation: 'above_absolute_maximum',
      action: 'SUPPRESSED'
    });
    
    return result;
  }

  // Check 2: Baseline deviation (if baseline is valid)
  if (baselineValid && baselineHR !== null && baselineHR > 0) {
    result.deviation = Math.abs(hrCandidateBpm - baselineHR);
    
    if (result.deviation > maxDeviationBpm) {
      result.suppressed = true;
      result.resultHr = null;
      result.reason = `HR deviation ${result.deviation.toFixed(1)} bpm exceeds max allowed ${maxDeviationBpm} bpm from baseline ${baselineHR.toFixed(1)} bpm - SUPPRESSED`;
      
      console.log(`🚫 [${RAW_GOVERNOR_IDS.ABSOLUTE_CLAMP}] ${RAW_LOG_REASONS.HR_EXCEEDS_LIMIT}:`, {
        hrCandidate: hrCandidateBpm.toFixed(1),
        baseline: baselineHR.toFixed(1),
        deviation: result.deviation.toFixed(1),
        maxAllowed: maxDeviationBpm,
        action: 'SUPPRESSED'
      });
      
      return result;
    }
  }

  // Check passed - HR within limits
  result.reason = 'HR within physiological limits';
  
  console.log(`✅ [${RAW_GOVERNOR_IDS.ABSOLUTE_CLAMP}] ${RAW_LOG_REASONS.HR_WITHIN_LIMIT}:`, {
    hrCandidate: hrCandidateBpm.toFixed(1),
    baseline: baselineHR?.toFixed(1) || 'N/A',
    deviation: result.deviation.toFixed(1),
    maxAllowed: maxDeviationBpm,
    action: 'PASSED'
  });

  return result;
}

/**
 * Check if HR should be suppressed (silence vs lying)
 */
export function shouldSuppressHR(clampResult: AbsoluteClampResult): boolean {
  return clampResult.suppressed;
}

/**
 * Get safe HR output (null if suppressed)
 */
export function getSafeHROutput(clampResult: AbsoluteClampResult): number | null {
  if (clampResult.suppressed) {
    return null; // Silence is better than lying
  }
  return clampResult.resultHr;
}

/**
 * Get suppression reason for logging/debugging
 */
export function getSuppressionReason(clampResult: AbsoluteClampResult): string | null {
  if (clampResult.suppressed) {
    return clampResult.reason;
  }
  return null;
}

/**
 * Adjust max deviation based on activity context
 * During exercise, allow larger deviations
 */
export function getContextualMaxDeviation(context: 'rest' | 'light_activity' | 'exercise'): number {
  switch (context) {
    case 'rest':
      return 20;
    case 'light_activity':
      return 35;
    case 'exercise':
      return 60;
    default:
      return DEFAULT_MAX_DEVIATION_BPM;
  }
}
