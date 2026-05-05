/**
 * Rest Settling Window
 * id: spectrasense.hr.rest_settling_window
 * 
 * Role: System pre-estimation
 * Applies to: [HR]
 * 
 * Rule:
 *   require:
 *     - stable_signal_duration >= 30s
 * 
 * on_violation:
 *   - suppress_hr
 * 
 * log_reason: insufficient_rest_settling
 * 
 * This governor ensures that the user has been in a confirmed resting state
 * for at least 30 continuous seconds before accepting HR readings.
 * If rest state is lost, the timer resets.
 */

import { RAW_GOVERNOR_IDS, RAW_LOG_REASONS } from './types';

// ════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ════════════════════════════════════════════════════════════════════════

export const REST_SETTLING_CONFIG = {
  // Required duration of stable rest state (seconds)
  REQUIRED_DURATION_SECONDS: 30,
  // Grace period for brief interruptions (ms)
  GRACE_PERIOD_MS: 1000,
  // Progress update interval for logging (seconds)
  LOG_INTERVAL_SECONDS: 5
};

// ════════════════════════════════════════════════════════════════════════
// TYPES
// ════════════════════════════════════════════════════════════════════════

export interface RestSettlingWindowResult {
  passed: boolean;
  stableSignalDuration: number;     // Seconds of continuous rest state
  requiredDuration: number;         // 30 seconds
  settlingProgress: number;         // 0-1 (0 = just started, 1 = fully settled)
  reason: string;
  logReason: string;
}

// ════════════════════════════════════════════════════════════════════════
// MODULE STATE
// ════════════════════════════════════════════════════════════════════════

let settlingStartTime: number | null = null;
let lastRestStateValid: boolean = false;
let lastLogTime: number = 0;
let lastGraceTime: number | null = null;

// ════════════════════════════════════════════════════════════════════════
// MAIN FUNCTION
// ════════════════════════════════════════════════════════════════════════

/**
 * Check if the rest settling window requirement is met.
 * 
 * @param isRestStateValid - Whether the current rest state gate has passed
 * @param currentTimestamp - Current time in milliseconds
 */
export function checkRestSettlingWindow(
  isRestStateValid: boolean,
  currentTimestamp: number
): RestSettlingWindowResult {
  // Handle rest state loss
  if (!isRestStateValid) {
    // Check grace period for brief interruptions
    if (settlingStartTime !== null && lastGraceTime === null) {
      lastGraceTime = currentTimestamp;
    } else if (lastGraceTime !== null) {
      const graceDuration = currentTimestamp - lastGraceTime;
      if (graceDuration > REST_SETTLING_CONFIG.GRACE_PERIOD_MS) {
        // Grace period exceeded - reset settling timer
        if (settlingStartTime !== null) {
          console.log(`⏹️ [${RAW_GOVERNOR_IDS.REST_SETTLING_WINDOW}] Rest state lost for ${(graceDuration / 1000).toFixed(1)}s - resetting settling timer`);
        }
        settlingStartTime = null;
        lastGraceTime = null;
      }
    }
    
    lastRestStateValid = false;
    
    return {
      passed: false,
      stableSignalDuration: 0,
      requiredDuration: REST_SETTLING_CONFIG.REQUIRED_DURATION_SECONDS,
      settlingProgress: 0,
      reason: 'Rest state not valid - settling timer paused/reset',
      logReason: RAW_LOG_REASONS.INSUFFICIENT_REST_SETTLING
    };
  }
  
  // Rest state is valid - clear grace period if any
  lastGraceTime = null;
  
  // Start timer if not started
  if (settlingStartTime === null) {
    settlingStartTime = currentTimestamp;
    console.log(`▶️ [${RAW_GOVERNOR_IDS.REST_SETTLING_WINDOW}] Rest state confirmed - starting ${REST_SETTLING_CONFIG.REQUIRED_DURATION_SECONDS}s settling timer`);
  }
  
  // Calculate duration
  const stableSignalDuration = (currentTimestamp - settlingStartTime) / 1000;
  const settlingProgress = Math.min(1, stableSignalDuration / REST_SETTLING_CONFIG.REQUIRED_DURATION_SECONDS);
  const passed = stableSignalDuration >= REST_SETTLING_CONFIG.REQUIRED_DURATION_SECONDS;
  
  // Log progress periodically
  if (currentTimestamp - lastLogTime >= REST_SETTLING_CONFIG.LOG_INTERVAL_SECONDS * 1000) {
    if (!passed) {
      console.log(`⏳ [${RAW_GOVERNOR_IDS.REST_SETTLING_WINDOW}] Settling: ${stableSignalDuration.toFixed(0)}s / ${REST_SETTLING_CONFIG.REQUIRED_DURATION_SECONDS}s (${(settlingProgress * 100).toFixed(0)}%)`);
    } else if (!lastRestStateValid) {
      console.log(`✅ [${RAW_GOVERNOR_IDS.REST_SETTLING_WINDOW}] Settling complete: ${stableSignalDuration.toFixed(1)}s stable`);
    }
    lastLogTime = currentTimestamp;
  }
  
  lastRestStateValid = passed;
  
  return {
    passed,
    stableSignalDuration,
    requiredDuration: REST_SETTLING_CONFIG.REQUIRED_DURATION_SECONDS,
    settlingProgress,
    reason: passed 
      ? `Settling complete: ${stableSignalDuration.toFixed(1)}s of stable rest state`
      : `Waiting for settling: ${stableSignalDuration.toFixed(0)}s / ${REST_SETTLING_CONFIG.REQUIRED_DURATION_SECONDS}s`,
    logReason: passed ? RAW_LOG_REASONS.REST_SETTLING_COMPLETE : RAW_LOG_REASONS.INSUFFICIENT_REST_SETTLING
  };
}

// ════════════════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ════════════════════════════════════════════════════════════════════════

/**
 * Get current settling progress (0-1).
 * Returns 0 if not started, 1 if fully settled.
 */
export function getSettlingProgress(): number {
  if (settlingStartTime === null) return 0;
  const duration = (Date.now() - settlingStartTime) / 1000;
  return Math.min(1, duration / REST_SETTLING_CONFIG.REQUIRED_DURATION_SECONDS);
}

/**
 * Get time remaining until settling is complete (seconds).
 * Returns 0 if already settled.
 */
export function getSettlingTimeRemaining(): number {
  if (settlingStartTime === null) return REST_SETTLING_CONFIG.REQUIRED_DURATION_SECONDS;
  const elapsed = (Date.now() - settlingStartTime) / 1000;
  return Math.max(0, REST_SETTLING_CONFIG.REQUIRED_DURATION_SECONDS - elapsed);
}

/**
 * Check if settling is complete.
 */
export function isSettlingComplete(): boolean {
  return getSettlingProgress() >= 1;
}

/**
 * Reset the settling window.
 * Call this when starting a new scan.
 */
export function resetSettlingWindow(): void {
  settlingStartTime = null;
  lastRestStateValid = false;
  lastLogTime = 0;
  lastGraceTime = null;
  console.log(`🔄 [${RAW_GOVERNOR_IDS.REST_SETTLING_WINDOW}] State reset`);
}
