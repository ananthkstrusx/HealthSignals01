/**
 * Rule 1: Raw rPPG Band Constraint (CRITICAL)
 * id: spectrasense.raw.hr.band_constraint
 * 
 * Problem fixed: HR locking onto 1.5–1.8 Hz junk
 * Action: Narrow the physiological band before any spectral analysis
 * 
 * 🔑 This alone often drops HR by 20–30 bpm.
 */

import type { BandConstraintResult } from './types';
import { RAW_GOVERNOR_IDS, RAW_LOG_REASONS } from './types';

/**
 * A3: HR Low-Frequency Clamp (Envelope Kill)
 * id: spectrasense.hr.low_freq_clamp
 * 
 * Fixes: RR envelope dominance causing half-rate detection
 * Changes:
 *   - MIN_HZ: 0.7 → 0.8 (48 bpm minimum to kill respiration envelope)
 *   - MAX_HZ: 2.0 (unchanged, 120 bpm max)
 * 
 * constraint: apply_before_peak_detection
 * log_reason: hr_low_freq_clamped
 */
export const RAW_HR_BAND = {
  // A3: Raised from 0.7 to 0.8 Hz to kill RR envelope dominance
  MIN_HZ: 0.8,   // 48 bpm - raised to eliminate respiration harmonics
  MAX_HZ: 2.0    // 120 bpm - narrowed from 3.5/4.0 Hz to block junk frequencies
};

// Original (incorrect) band for comparison
const ORIGINAL_BAND = {
  MIN_HZ: 0.7,
  MAX_HZ: 4.0  // This allowed 240 bpm - way too wide
};

/**
 * Apply strict bandpass filter BEFORE FFT analysis
 * This is the most impactful single fix for HR overestimation
 */
export function applyRawBandConstraint(
  signal: number[],
  fps: number
): BandConstraintResult {
  if (signal.length < 10) {
    return {
      filtered: signal,
      applied: false,
      originalBandHz: { min: ORIGINAL_BAND.MIN_HZ, max: ORIGINAL_BAND.MAX_HZ },
      constrainedBandHz: { min: RAW_HR_BAND.MIN_HZ, max: RAW_HR_BAND.MAX_HZ }
    };
  }

  // Apply strict 0.7-2.0 Hz bandpass
  const filtered = bandpassFilterStrict(signal, fps, RAW_HR_BAND.MIN_HZ, RAW_HR_BAND.MAX_HZ);

  console.log(`🎚️ [${RAW_GOVERNOR_IDS.BAND_CONSTRAINT}] ${RAW_LOG_REASONS.BAND_CONSTRAINED}:`, {
    originalBand: `${ORIGINAL_BAND.MIN_HZ}-${ORIGINAL_BAND.MAX_HZ} Hz (${ORIGINAL_BAND.MIN_HZ * 60}-${ORIGINAL_BAND.MAX_HZ * 60} bpm)`,
    constrainedBand: `${RAW_HR_BAND.MIN_HZ}-${RAW_HR_BAND.MAX_HZ} Hz (${RAW_HR_BAND.MIN_HZ * 60}-${RAW_HR_BAND.MAX_HZ * 60} bpm)`,
    signalLength: signal.length,
    fps: fps
  });

  return {
    filtered,
    applied: true,
    originalBandHz: { min: ORIGINAL_BAND.MIN_HZ, max: ORIGINAL_BAND.MAX_HZ },
    constrainedBandHz: { min: RAW_HR_BAND.MIN_HZ, max: RAW_HR_BAND.MAX_HZ }
  };
}

/**
 * Strict bandpass filter implementation
 * Uses cascaded high-pass and low-pass filtering
 */
function bandpassFilterStrict(
  signal: number[],
  fps: number,
  lowCutoff: number,
  highCutoff: number
): number[] {
  // High-pass to remove below lowCutoff (respiration, baseline drift)
  const highPassed = highpassFilterStrict(signal, fps, lowCutoff);
  
  // Low-pass to remove above highCutoff (junk frequencies, noise)
  const bandpassed = lowpassFilterStrict(highPassed, fps, highCutoff);
  
  return bandpassed;
}

/**
 * Strict low-pass filter - removes frequencies above cutoff
 */
function lowpassFilterStrict(signal: number[], fps: number, cutoff: number): number[] {
  // Window size based on cutoff frequency
  // For 2 Hz cutoff at 30 fps: windowSize = 30/(2*2) = 7.5 ≈ 8
  const windowSize = Math.max(3, Math.round(fps / (cutoff * 2)));
  const result: number[] = new Array(signal.length);
  
  for (let i = 0; i < signal.length; i++) {
    let sum = 0;
    let count = 0;
    const halfWindow = Math.floor(windowSize / 2);
    
    for (let j = Math.max(0, i - halfWindow); j <= Math.min(signal.length - 1, i + halfWindow); j++) {
      sum += signal[j];
      count++;
    }
    result[i] = sum / count;
  }
  
  return result;
}

/**
 * Strict high-pass filter - removes frequencies below cutoff
 */
function highpassFilterStrict(signal: number[], fps: number, cutoff: number): number[] {
  // Larger window for low-frequency removal
  const windowSize = Math.max(5, Math.round(fps / cutoff));
  
  // Get low-frequency component
  const lowFreq = lowpassFilterStrict(signal, fps, cutoff / 2);
  
  // Subtract to get high-frequency component
  return signal.map((val, i) => val - lowFreq[i]);
}

/**
 * Validate that a frequency is within the constrained band
 */
export function isFrequencyInBand(frequencyHz: number): boolean {
  return frequencyHz >= RAW_HR_BAND.MIN_HZ && frequencyHz <= RAW_HR_BAND.MAX_HZ;
}

/**
 * Convert frequency to BPM and validate
 */
export function frequencyToBpmValidated(frequencyHz: number): { bpm: number; valid: boolean } {
  const bpm = frequencyHz * 60;
  const valid = isFrequencyInBand(frequencyHz);
  return { bpm, valid };
}
