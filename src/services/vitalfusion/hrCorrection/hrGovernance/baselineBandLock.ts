/**
 * HR Frequency Band Lock (Baseline-Adaptive)
 * id: spectrasense.hr.band_lock
 * 
 * Prevents FFT from ever considering illegal HR frequencies once baseline exists.
 * Discards FFT peaks outside baseline ± 15%.
 */

import type { BandLockResult } from './types';

/**
 * Check if a candidate HR is within the baseline band
 * @param candidateHR - HR candidate in bpm
 * @param baselineHR - User's calibrated baseline HR in bpm
 * @param tolerancePercent - Tolerance percentage (default 15%)
 */
export function checkBaselineBandLock(
  candidateHR: number,
  baselineHR: number | null,
  tolerancePercent: number = 15
): BandLockResult {
  // No baseline - allow all physiological HR (40-200 bpm)
  if (!baselineHR || baselineHR <= 0) {
    return {
      inBand: candidateHR >= 40 && candidateHR <= 200,
      allowedMin: 40,
      allowedMax: 200,
      reason: 'no_baseline_available_using_physiological_range'
    };
  }
  
  const tolerance = baselineHR * (tolerancePercent / 100);
  const allowedMin = Math.max(40, baselineHR - tolerance);
  const allowedMax = Math.min(200, baselineHR + tolerance);
  
  const inBand = candidateHR >= allowedMin && candidateHR <= allowedMax;
  
  if (!inBand) {
    console.log(`🚫 BAND LOCK REJECTED: HR ${candidateHR.toFixed(0)} bpm outside band [${allowedMin.toFixed(0)}-${allowedMax.toFixed(0)}] (baseline: ${baselineHR} bpm ±${tolerancePercent}%)`);
  }
  
  return {
    inBand,
    allowedMin,
    allowedMax,
    reason: inBand 
      ? `within_baseline_band_${baselineHR}bpm_±${tolerancePercent}%`
      : `hr_outside_baseline_band_${candidateHR.toFixed(0)}bpm_not_in_[${allowedMin.toFixed(0)}-${allowedMax.toFixed(0)}]`
  };
}

/**
 * Filter peaks to only those within the baseline band
 */
export function filterPeaksToBaselineBand(
  peaks: { frequencyHz: number; power: number }[],
  baselineHR: number | null,
  tolerancePercent: number = 15
): { frequencyHz: number; power: number }[] {
  return peaks.filter(peak => {
    const hrBpm = peak.frequencyHz * 60;
    const result = checkBaselineBandLock(hrBpm, baselineHR, tolerancePercent);
    return result.inBand;
  });
}

/**
 * Get the allowed HR band for a given baseline
 */
export function getBaselineBand(
  baselineHR: number | null,
  tolerancePercent: number = 15
): { min: number; max: number } {
  if (!baselineHR || baselineHR <= 0) {
    return { min: 40, max: 200 };
  }
  
  const tolerance = baselineHR * (tolerancePercent / 100);
  return {
    min: Math.max(40, baselineHR - tolerance),
    max: Math.min(200, baselineHR + tolerance)
  };
}
