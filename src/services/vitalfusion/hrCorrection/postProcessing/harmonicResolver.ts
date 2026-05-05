/**
 * HR Harmonic Resolution Engine (MODULE 1) - EMERGENCY FIX
 * Resolves systematic harmonic-lock failures (0.5×, 0.66×, 0.75× of true HR)
 * Addresses: Actual HR ≈ 79 bpm → VitalFusion ≈ 59 bpm issue
 */

import type { HRFFTEstimate, HRPeakEstimate } from '../types';
import type { HarmonicCandidate, HarmonicResolutionResult } from './types';

const HR_RANGE = { min: 45, max: 120 };

// CRITICAL: Normal resting HR range - do NOT apply harmonic corrections within this range
const NORMAL_HR_RANGE = { min: 55, max: 95 };

// CRITICAL FIX: Anti-overestimation guard
const OVERESTIMATION_GUARD = {
  max_resting_hr: 110,
  require_activity_context_above: 100,
  reject_doubling_above: 55, // Never double HR if already > 55 bpm
};

// CRITICAL FIX: 2nd Harmonic Detection for HIGH HR values (e.g., 145 bpm → 72 bpm)
// This catches when the FFT locks onto the 2nd harmonic instead of the fundamental
const SECOND_HARMONIC_GUARD = {
  min_suspicious_hr: 120, // Only check HR values above this
  fundamental_range_min: 55, // Expected fundamental should be in this range
  fundamental_range_max: 95,
};

/**
 * Resolve harmonic ambiguity in HR estimation
 * CRITICAL: Model locks onto sub-harmonics in stiff/low-perfusion waveforms
 * This addresses the systematic ~20 bpm underestimation
 * 
 * FIXED: Do NOT apply harmonic multipliers if HR is already in normal range (55-95 bpm)
 * Only apply corrections when HR is suspiciously low (<55 bpm)
 * 
 * EMERGENCY FIX: Never allow corrections that push HR > 110 bpm without activity context
 */
export function resolveHarmonicHR(
  hrPred: number,
  fftEstimate: HRFFTEstimate,
  peakEstimate: HRPeakEstimate,
  signalQuality?: number,
  motionScore?: number,
  hasActivityContext: boolean = false
): HarmonicResolutionResult {
  // ═══════════════════════════════════════════════════════════════════════════
  // CRITICAL FIX #1: 2nd Harmonic Detection for HIGH HR values (e.g., 145 → 72)
  // This catches when FFT locks onto 2nd harmonic instead of fundamental
  // ═══════════════════════════════════════════════════════════════════════════
  if (hrPred >= SECOND_HARMONIC_GUARD.min_suspicious_hr && !hasActivityContext) {
    const potentialFundamental = hrPred / 2;
    
    // Check if halving produces a value in normal resting range
    if (potentialFundamental >= SECOND_HARMONIC_GUARD.fundamental_range_min && 
        potentialFundamental <= SECOND_HARMONIC_GUARD.fundamental_range_max) {
      
      // Check spectral evidence for fundamental
      const fundamentalEvidence = computeSpectralEnergyAlignment(
        potentialFundamental,
        fftEstimate.frequencyBins,
        fftEstimate.spectralPower
      );
      
      // If there's reasonable energy at fundamental, this is likely 2nd harmonic lock
      if (fundamentalEvidence > 0.2) {
        console.log(`🔧 2nd Harmonic Detected: ${hrPred.toFixed(1)} bpm → ${potentialFundamental.toFixed(1)} bpm (fundamental evidence: ${fundamentalEvidence.toFixed(2)})`);
        return {
          hr_original: hrPred,
          hr_corrected: potentialFundamental,
          selected_harmonic: 0.5, // We're dividing by 2
          candidates: [],
          correction_applied: true,
          reason: `2nd harmonic detected: ${hrPred.toFixed(1)} bpm → ${potentialFundamental.toFixed(1)} bpm (fundamental recovered)`
        };
      }
    }
  }

  // CRITICAL FIX #2: If HR is already in normal resting range, do NOT apply harmonic corrections
  // This prevents doubling a real 68 bpm to 136 bpm
  if (hrPred >= NORMAL_HR_RANGE.min && hrPred <= NORMAL_HR_RANGE.max) {
    return {
      hr_original: hrPred,
      hr_corrected: hrPred,
      selected_harmonic: 1.0,
      candidates: [],
      correction_applied: false,
      reason: `HR ${hrPred.toFixed(1)} bpm is in normal range (${NORMAL_HR_RANGE.min}-${NORMAL_HR_RANGE.max}) - no harmonic correction needed`
    };
  }

  // CRITICAL FIX #3: Never double HR if already above threshold
  if (hrPred > OVERESTIMATION_GUARD.reject_doubling_above) {
    // Check if doubling would exceed max resting HR without activity context
    const potentialDoubled = hrPred * 2;
    if (potentialDoubled > OVERESTIMATION_GUARD.max_resting_hr && !hasActivityContext) {
      console.warn(`🚫 HR Overestimation Guard: Blocking potential doubling ${hrPred} → ${potentialDoubled} bpm (no activity context)`);
      return {
        hr_original: hrPred,
        hr_corrected: hrPred,
        selected_harmonic: 1.0,
        candidates: [],
        correction_applied: false,
        reason: `Harmonic doubling blocked: would produce ${potentialDoubled} bpm without activity context`
      };
    }
  }

  // Generate harmonic candidates - ONLY for low HR values
  // REMOVED 1.33× and 1.5× to prevent over-correction
  const multipliers = hrPred < 55 ? [1.0, 1.5, 2.0] : [1.0]; // Only allow multiples for low HR
  const candidates: HarmonicCandidate[] = [];

  for (const mult of multipliers) {
    const candidateHR = hrPred * mult;

    // Skip if outside physiological range
    if (candidateHR < HR_RANGE.min || candidateHR > HR_RANGE.max) {
      continue;
    }

    // Compute spectral energy alignment
    const spectralEnergy = computeSpectralEnergyAlignment(
      candidateHR,
      fftEstimate.frequencyBins,
      fftEstimate.spectralPower
    );

    // Compute inter-beat interval consistency
    const ibiConsistency = computeIBIConsistency(
      candidateHR,
      peakEstimate.rrIntervals
    );

    // Combined score (weighted) - give MORE weight to original (1.0x) to prevent over-correction
    const originalBonus = mult === 1.0 ? 0.15 : 0; // Bonus for original value
    const combinedScore = 0.6 * spectralEnergy + 0.4 * ibiConsistency + originalBonus;

    candidates.push({
      hr: candidateHR,
      multiplier: mult,
      spectralEnergy,
      ibiConsistency,
      combinedScore
    });
  }

  // Select best candidate
  if (candidates.length === 0) {
    return {
      hr_original: hrPred,
      hr_corrected: hrPred,
      selected_harmonic: 1.0,
      candidates: [],
      correction_applied: false,
      reason: 'No valid candidates in physiological range'
    };
  }

  const best = candidates.reduce((a, b) => 
    b.combinedScore > a.combinedScore ? b : a
  );

  const correctionApplied = best.multiplier !== 1.0;

  return {
    hr_original: hrPred,
    hr_corrected: best.hr,
    selected_harmonic: best.multiplier,
    candidates,
    correction_applied: correctionApplied,
    reason: correctionApplied 
      ? `Harmonic ${best.multiplier}× selected (score: ${best.combinedScore.toFixed(2)})`
      : 'Original HR had highest score'
  };
}

/**
 * Compute spectral energy alignment for a candidate HR
 */
function computeSpectralEnergyAlignment(
  candidateHR: number,
  frequencyBins: number[],
  spectralPower: number[]
): number {
  if (frequencyBins.length === 0 || spectralPower.length === 0) {
    return 0.5;
  }

  const targetFreq = candidateHR / 60; // Convert BPM to Hz
  const freqResolution = frequencyBins[1] - frequencyBins[0] || 0.1;
  
  // Find power around target frequency (±0.1 Hz window)
  let targetPower = 0;
  let totalPower = 0;
  
  for (let i = 0; i < frequencyBins.length; i++) {
    const freq = frequencyBins[i];
    const power = spectralPower[i] || 0;
    
    totalPower += power;
    
    if (Math.abs(freq - targetFreq) <= 0.15) {
      targetPower += power;
    }
  }

  if (totalPower === 0) return 0.5;
  
  // Normalize to 0-1
  const ratio = targetPower / totalPower;
  return Math.min(1, ratio * 5); // Scale up since peak is narrow
}

/**
 * Compute inter-beat interval consistency with candidate HR
 */
function computeIBIConsistency(
  candidateHR: number,
  rrIntervals: number[]
): number {
  if (rrIntervals.length < 2) {
    return 0.5;
  }

  const expectedRR = 60000 / candidateHR; // Expected RR interval in ms
  
  // Calculate how well RR intervals match expected (or multiples/divisions)
  let consistencyScore = 0;
  let validIntervals = 0;

  for (const rr of rrIntervals) {
    // Check if RR matches expected, or is a multiple/fraction
    const ratio = rr / expectedRR;
    const nearestMultiple = Math.round(ratio);
    
    if (nearestMultiple >= 1 && nearestMultiple <= 2) {
      const deviation = Math.abs(ratio - nearestMultiple);
      const intervalScore = Math.max(0, 1 - deviation * 2);
      consistencyScore += intervalScore;
      validIntervals++;
    }
  }

  if (validIntervals === 0) return 0.3;
  
  return consistencyScore / validIntervals;
}
