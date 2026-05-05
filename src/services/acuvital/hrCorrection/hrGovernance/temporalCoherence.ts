/**
 * Temporal HR Coherence Gate
 * id: spectrasense.hr.temporal_coherence
 * 
 * Prevents impossible HR jumps at rest.
 * Max jump: 10 bpm at rest, 25 bpm during activity.
 */

import type { TemporalCoherenceResult } from './types';

// Module-level state for temporal coherence
let lastValidHR: number | null = null;
let lastHRTimestamp: number = 0;

// Timeout after which we reset temporal state (10 seconds)
const TEMPORAL_TIMEOUT_MS = 10000;

/**
 * Check if current HR is temporally coherent with previous readings
 * @param currentHR - Current HR candidate in bpm
 * @param isResting - Whether user is at rest (affects max jump threshold)
 * @param maxJumpBpmAtRest - Maximum allowed jump at rest (default 10 bpm)
 * @param maxJumpBpmActive - Maximum allowed jump during activity (default 25 bpm)
 */
export function checkTemporalCoherence(
  currentHR: number,
  isResting: boolean = true,
  maxJumpBpmAtRest: number = 10,
  maxJumpBpmActive: number = 25
): TemporalCoherenceResult {
  const maxJump = isResting ? maxJumpBpmAtRest : maxJumpBpmActive;
  const now = Date.now();
  
  // First reading or timeout - always accept
  if (lastValidHR === null || now - lastHRTimestamp > TEMPORAL_TIMEOUT_MS) {
    return {
      isCoherent: true,
      currentHR,
      lastValidHR,
      jumpBpm: 0,
      maxAllowedJump: maxJump,
      reason: lastValidHR === null ? 'first_reading' : 'temporal_timeout_reset'
    };
  }
  
  const jumpBpm = Math.abs(currentHR - lastValidHR);
  const isCoherent = jumpBpm <= maxJump;
  
  if (!isCoherent) {
    const state = isResting ? 'rest' : 'active';
    console.log(`🚫 TEMPORAL JUMP REJECTED: HR ${lastValidHR.toFixed(0)} → ${currentHR.toFixed(0)} bpm (jump: ${jumpBpm.toFixed(0)}, max at ${state}: ${maxJump})`);
  }
  
  return {
    isCoherent,
    currentHR,
    lastValidHR,
    jumpBpm,
    maxAllowedJump: maxJump,
    reason: isCoherent 
      ? 'within_temporal_coherence'
      : `hr_temporal_jump_${jumpBpm.toFixed(0)}bpm_exceeds_max_${maxJump}_at_${isResting ? 'rest' : 'active'}`
  };
}

/**
 * Update the last valid HR (call when HR passes all governance)
 */
export function updateLastValidHR(hr: number): void {
  lastValidHR = hr;
  lastHRTimestamp = Date.now();
}

/**
 * Get the last valid HR
 */
export function getLastValidHR(): number | null {
  const now = Date.now();
  // Return null if timed out
  if (lastHRTimestamp > 0 && now - lastHRTimestamp > TEMPORAL_TIMEOUT_MS) {
    return null;
  }
  return lastValidHR;
}

/**
 * Reset temporal coherence state
 */
export function resetTemporalCoherenceState(): void {
  lastValidHR = null;
  lastHRTimestamp = 0;
}

/**
 * Get time since last valid HR reading
 */
export function getTimeSinceLastValidHR(): number {
  if (lastHRTimestamp === 0) return Infinity;
  return Date.now() - lastHRTimestamp;
}
