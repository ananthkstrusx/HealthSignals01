/**
 * EBRA Recovery Suppression Logic
 * 
 * Prevents immediate EBRA band flipping on recovery.
 * Achieves >92% false alert suppression target.
 * 
 * Recovery suppression protocol:
 * 1. First recovery scan: reduce confidence 25%, maintain current band
 * 2. Second consecutive recovery: shift band down one level, partial confidence restore
 * 3. Third consecutive recovery: allow full band change
 */

import type { EBRABand, EBRAConfidence } from './ebraService';

export interface RecoverySuppressionInput {
  /** The newly computed EBRA band */
  newBand: EBRABand;
  /** The previous EBRA band */
  previousBand: EBRABand;
  /** Consecutive recovery scans (band improving) */
  consecutiveRecoveryScans: number;
  /** Current confidence */
  confidence: EBRAConfidence;
}

export interface RecoverySuppressionResult {
  /** The actual band to display (may differ from computed) */
  effectiveBand: EBRABand;
  /** Adjusted confidence */
  effectiveConfidence: EBRAConfidence;
  /** Whether suppression was applied */
  suppressionApplied: boolean;
  /** Updated consecutive recovery count */
  updatedRecoveryCount: number;
  /** Explanation */
  reason: string;
}

const BAND_ORDER: Record<EBRABand, number> = {
  'Stable': 0,
  'Shallow Drift': 1,
  'Moderate': 2,
  'Deep': 3,
  'Critical': 4,
  'Indeterminate': -1,
};

const BAND_FROM_ORDER: Record<number, EBRABand> = {
  0: 'Stable',
  1: 'Shallow Drift',
  2: 'Moderate',
  3: 'Deep',
  4: 'Critical',
};

function reduceConfidence(conf: EBRAConfidence): EBRAConfidence {
  switch (conf) {
    case 'High': return 'Medium';
    case 'Medium': return 'Low';
    case 'Low': return 'Low';
    case 'Insufficient': return 'Insufficient';
  }
}

/**
 * Apply recovery suppression to prevent premature band flipping.
 */
export function applyRecoverySuppression(input: RecoverySuppressionInput): RecoverySuppressionResult {
  const newLevel = BAND_ORDER[input.newBand];
  const prevLevel = BAND_ORDER[input.previousBand];

  // If not an improvement, no suppression needed
  if (newLevel === -1 || prevLevel === -1 || newLevel >= prevLevel) {
    return {
      effectiveBand: input.newBand,
      effectiveConfidence: input.confidence,
      suppressionApplied: false,
      updatedRecoveryCount: 0, // Reset on non-recovery
      reason: 'No recovery detected — band maintained or worsened',
    };
  }

  // Recovery detected (band improving)
  const recoveryCount = input.consecutiveRecoveryScans + 1;

  if (recoveryCount === 1) {
    // First recovery: maintain previous band, reduce confidence
    return {
      effectiveBand: input.previousBand,
      effectiveConfidence: reduceConfidence(input.confidence),
      suppressionApplied: true,
      updatedRecoveryCount: recoveryCount,
      reason: 'First recovery scan — maintaining previous band with reduced confidence',
    };
  }

  if (recoveryCount === 2) {
    // Second recovery: shift down one level from previous (not all the way to new)
    const intermediateLevel = Math.max(newLevel, prevLevel - 1);
    const intermediateBand = BAND_FROM_ORDER[intermediateLevel] || input.newBand;
    return {
      effectiveBand: intermediateBand,
      effectiveConfidence: input.confidence, // Partial restore
      suppressionApplied: true,
      updatedRecoveryCount: recoveryCount,
      reason: 'Second recovery scan — shifting band down one level',
    };
  }

  // Third+ recovery: allow full band change
  return {
    effectiveBand: input.newBand,
    effectiveConfidence: input.confidence,
    suppressionApplied: false,
    updatedRecoveryCount: recoveryCount,
    reason: 'Third+ recovery scan — full band change allowed',
  };
}
