/**
 * RR Harmonic Rejection (CRITICAL)
 * id: spectrasense.hr.rr_harmonic_rejection
 * 
 * Explicitly rejects 2× / 3× respiration harmonic that causes ~98 bpm errors.
 * This is the SINGLE MOST IMPORTANT FIX for HR estimation accuracy.
 */

import type { RRHarmonicCheckResult } from './types';

// Module-level state for RR frequency
let currentRRFrequencyHz: number | null = null;

/**
 * Update the current RR frequency for harmonic rejection
 */
export function updateRRFrequency(rrFrequencyHz: number): void {
  currentRRFrequencyHz = rrFrequencyHz;
}

/**
 * Get the current RR frequency
 */
export function getCurrentRRFrequency(): number | null {
  return currentRRFrequencyHz;
}

/**
 * Check if a candidate HR frequency is an RR harmonic
 * @param hrFrequencyHz - HR candidate frequency in Hz
 * @param rrFrequencyHz - Respiration rate frequency in Hz (optional, uses stored value if not provided)
 * @param toleranceHz - Tolerance for harmonic matching (default 0.05 Hz = 3 bpm)
 */
export function checkRRHarmonicRejection(
  hrFrequencyHz: number,
  rrFrequencyHz: number | null = currentRRFrequencyHz,
  toleranceHz: number = 0.05
): RRHarmonicCheckResult {
  if (!rrFrequencyHz || rrFrequencyHz <= 0) {
    return {
      isRrHarmonic: false,
      harmonicType: null,
      rrFrequencyHz: null,
      hrFrequencyHz,
      reason: 'no_rr_frequency_available'
    };
  }
  
  const rr2x = rrFrequencyHz * 2;
  const rr3x = rrFrequencyHz * 3;
  
  // Check if HR is within tolerance of 2× RR
  if (Math.abs(hrFrequencyHz - rr2x) < toleranceHz) {
    const hrBpm = hrFrequencyHz * 60;
    const rrBreaths = rrFrequencyHz * 60;
    console.log(`🚫 RR HARMONIC REJECTED: HR ${hrBpm.toFixed(1)} bpm ≈ 2× RR ${rrBreaths.toFixed(1)} breaths/min`);
    return {
      isRrHarmonic: true,
      harmonicType: '2x_rr',
      rrFrequencyHz,
      hrFrequencyHz,
      reason: `hr_is_2x_rr_harmonic_${hrBpm.toFixed(0)}bpm≈2×${rrBreaths.toFixed(0)}breaths`
    };
  }
  
  // Check if HR is within tolerance of 3× RR
  if (Math.abs(hrFrequencyHz - rr3x) < toleranceHz) {
    const hrBpm = hrFrequencyHz * 60;
    const rrBreaths = rrFrequencyHz * 60;
    console.log(`🚫 RR HARMONIC REJECTED: HR ${hrBpm.toFixed(1)} bpm ≈ 3× RR ${rrBreaths.toFixed(1)} breaths/min`);
    return {
      isRrHarmonic: true,
      harmonicType: '3x_rr',
      rrFrequencyHz,
      hrFrequencyHz,
      reason: `hr_is_3x_rr_harmonic_${hrBpm.toFixed(0)}bpm≈3×${rrBreaths.toFixed(0)}breaths`
    };
  }
  
  return {
    isRrHarmonic: false,
    harmonicType: null,
    rrFrequencyHz,
    hrFrequencyHz,
    reason: 'hr_not_rr_harmonic'
  };
}

/**
 * Filter out peaks that are RR harmonics
 */
export function filterRRHarmonics(
  peaks: { frequencyHz: number; power: number }[],
  rrFrequencyHz: number | null = currentRRFrequencyHz,
  toleranceHz: number = 0.05
): { frequencyHz: number; power: number }[] {
  if (!rrFrequencyHz) return peaks;
  
  return peaks.filter(peak => {
    const result = checkRRHarmonicRejection(peak.frequencyHz, rrFrequencyHz, toleranceHz);
    return !result.isRrHarmonic;
  });
}

/**
 * Reset RR frequency state
 */
export function resetRRHarmonicState(): void {
  currentRRFrequencyHz = null;
}
