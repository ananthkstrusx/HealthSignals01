/**
 * HR Authority Lock (MODULE 0) - CRITICAL FIX
 * Prevents downstream pipeline corruption of accurate raw HR
 * 
 * RULE: If raw rPPG HR has signal_quality >= 0.7, LOCK it.
 * No downstream corrections allowed after lock.
 */

import type { HRCorrectionLog } from './types';

export interface HRAuthorityLockResult {
  hr_locked: number;
  is_locked: boolean;
  lock_reason: string;
  signal_quality: number;
  raw_hr: number;
}

// Lock state
let hrLocked = false;
let lockedHRValue: number | null = null;

/**
 * Check if raw HR should be locked (protected from correction)
 * Lock if signal quality is good enough that raw HR is trustworthy
 */
export function checkHRAuthorityLock(
  rawHR: number,
  signalQuality: number,
  snr: number,
  peakConfidence: number,
  logs: HRCorrectionLog[]
): HRAuthorityLockResult {
  // Compute composite quality score
  const qualityScore = (signalQuality * 0.4) + (Math.min(snr / 15, 1) * 0.3) + (peakConfidence * 0.3);
  
  // LOCK THRESHOLD: If quality >= 0.65, raw HR is accurate enough
  // This prevents over-correction of already-good values
  const LOCK_THRESHOLD = 0.65;
  
  // Also check if HR is in physiologically plausible range
  const isPlausible = rawHR >= 45 && rawHR <= 180;
  
  if (qualityScore >= LOCK_THRESHOLD && isPlausible) {
    hrLocked = true;
    lockedHRValue = rawHR;
    
    logs.push({
      timestamp: Date.now(),
      hr_before: rawHR,
      hr_after: rawHR,
      correction_module: 'authority_lock',
      correction_reason: `HR LOCKED at ${rawHR} bpm (quality: ${(qualityScore * 100).toFixed(0)}%, SNR: ${snr.toFixed(1)}dB) - NO downstream corrections allowed`,
      confidence_before: qualityScore,
      confidence_after: qualityScore,
      metadata: {
        signal_quality: signalQuality,
        snr,
        peak_confidence: peakConfidence,
        composite_quality: qualityScore,
        lock_threshold: LOCK_THRESHOLD
      }
    });
    
    return {
      hr_locked: rawHR,
      is_locked: true,
      lock_reason: `Quality ${(qualityScore * 100).toFixed(0)}% >= ${LOCK_THRESHOLD * 100}% threshold`,
      signal_quality: qualityScore,
      raw_hr: rawHR
    };
  }
  
  // Not locked - allow corrections
  return {
    hr_locked: rawHR,
    is_locked: false,
    lock_reason: `Quality ${(qualityScore * 100).toFixed(0)}% < ${LOCK_THRESHOLD * 100}% threshold - corrections allowed`,
    signal_quality: qualityScore,
    raw_hr: rawHR
  };
}

/**
 * Check if HR is currently locked
 */
export function isHRLocked(): boolean {
  return hrLocked;
}

/**
 * Get the locked HR value
 */
export function getLockedHR(): number | null {
  return lockedHRValue;
}

/**
 * Reset lock state (call at start of new scan)
 */
export function resetHRAuthorityLock(): void {
  hrLocked = false;
  lockedHRValue = null;
}
