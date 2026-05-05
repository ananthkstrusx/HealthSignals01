/**
 * A4: Subharmonic Correction
 * id: spectrasense.hr.subharmonic_correction
 * role: system
 * stage: pre_estimation
 * applies_to: [HR]
 * 
 * ⚠️ EMERGENCY FIX - STEP 2: TEMPORARILY DISABLED
 * 
 * Reason: When beat detection is already broken (under-counting),
 * doubling a bad count creates instability, not improvement.
 * 
 * This module is DISABLED until peak detection is fixed.
 * Set SUBHARMONIC_MODULE_DISABLED = false to re-enable.
 * 
 * Original problem fixed: HR_time ≈ true HR / 2 (half-rate detection)
 * 
 * log_reason: subharmonic_disabled_for_debug
 */

// EMERGENCY FIX: Temporarily disable subharmonic correction
export const SUBHARMONIC_MODULE_DISABLED = true;

export interface SubharmonicCorrectionResult {
  correctionApplied: boolean;
  originalHrTimeDomain: number;
  originalHrFrequencyDomain: number;
  correctedHr: number;
  reason: string;
  logReason: string;
  // Revalidation results
  revalidatedPulseExistence?: boolean;
  revalidatedConsistency?: boolean;
}

export const SUBHARMONIC_THRESHOLDS = {
  // If time-domain HR is below this, check for subharmonic
  MAX_TIME_DOMAIN_HR_FOR_CHECK: 40,
  // Tolerance for frequency domain matching 2x time domain
  FREQ_DOMAIN_TOLERANCE_BPM: 6,
  // Minimum HR after correction
  MIN_CORRECTED_HR: 48,
  // Maximum HR after correction
  MAX_CORRECTED_HR: 120
};

/**
 * Detect and correct subharmonic (half-rate) HR detection
 * 
 * This catches the common case where peak detection finds every other beat,
 * resulting in HR estimates around 25-35 bpm when true HR is 50-70 bpm.
 * 
 * The frequency domain often correctly shows the fundamental at 2x the
 * time-domain estimate, confirming the half-rate issue.
 */
export function applySubharmonicCorrection(
  hrTimeDomain: number,
  hrFrequencyDomain: number,
  pulseMorphologyPresent: boolean,
  peakIndices: number[] = [],
  signal: number[] = [],
  fps: number = 30
): SubharmonicCorrectionResult {
  // EMERGENCY FIX - STEP 2: Subharmonic correction DISABLED
  if (SUBHARMONIC_MODULE_DISABLED) {
    console.log(`🚫 [A4_SUBHARMONIC] DISABLED FOR DEBUG - subharmonic correction bypassed`);
    return {
      correctionApplied: false,
      originalHrTimeDomain: hrTimeDomain,
      originalHrFrequencyDomain: hrFrequencyDomain,
      correctedHr: hrTimeDomain,
      reason: 'subharmonic_disabled_for_debug',
      logReason: 'subharmonic_disabled_for_debug'
    };
  }

  // Condition 1: Time-domain HR is suspiciously low (< 40 bpm)
  if (hrTimeDomain >= SUBHARMONIC_THRESHOLDS.MAX_TIME_DOMAIN_HR_FOR_CHECK) {
    return {
      correctionApplied: false,
      originalHrTimeDomain: hrTimeDomain,
      originalHrFrequencyDomain: hrFrequencyDomain,
      correctedHr: hrTimeDomain,
      reason: `time_domain_hr_${hrTimeDomain.toFixed(0)}_>=_${SUBHARMONIC_THRESHOLDS.MAX_TIME_DOMAIN_HR_FOR_CHECK}_no_correction_needed`,
      logReason: 'hr_subharmonic_not_needed'
    };
  }

  // Condition 2: Frequency domain shows ~2x the time-domain HR
  const expectedFreqDomainHr = 2 * hrTimeDomain;
  const freqDomainMatches2x = hrFrequencyDomain >= (expectedFreqDomainHr - SUBHARMONIC_THRESHOLDS.FREQ_DOMAIN_TOLERANCE_BPM);

  if (!freqDomainMatches2x) {
    return {
      correctionApplied: false,
      originalHrTimeDomain: hrTimeDomain,
      originalHrFrequencyDomain: hrFrequencyDomain,
      correctedHr: hrTimeDomain,
      reason: `freq_domain_${hrFrequencyDomain.toFixed(0)}_not_matching_2x_time_domain_${(2 * hrTimeDomain).toFixed(0)}`,
      logReason: 'hr_subharmonic_freq_mismatch'
    };
  }

  // Condition 3: Pulse morphology must be present (proves real cardiac signal)
  if (!pulseMorphologyPresent) {
    return {
      correctionApplied: false,
      originalHrTimeDomain: hrTimeDomain,
      originalHrFrequencyDomain: hrFrequencyDomain,
      correctedHr: hrTimeDomain,
      reason: 'pulse_morphology_not_present_cannot_apply_subharmonic_correction',
      logReason: 'hr_subharmonic_no_morphology'
    };
  }

  // All conditions met - apply 2x correction
  const correctedHr = 2 * hrTimeDomain;

  // Validate corrected HR is within physiological bounds
  if (correctedHr < SUBHARMONIC_THRESHOLDS.MIN_CORRECTED_HR || 
      correctedHr > SUBHARMONIC_THRESHOLDS.MAX_CORRECTED_HR) {
    return {
      correctionApplied: false,
      originalHrTimeDomain: hrTimeDomain,
      originalHrFrequencyDomain: hrFrequencyDomain,
      correctedHr: hrTimeDomain,
      reason: `corrected_hr_${correctedHr.toFixed(0)}_outside_bounds_[${SUBHARMONIC_THRESHOLDS.MIN_CORRECTED_HR}-${SUBHARMONIC_THRESHOLDS.MAX_CORRECTED_HR}]`,
      logReason: 'hr_subharmonic_out_of_bounds'
    };
  }

  // Revalidate: Check if the doubled HR makes sense with peak spacing
  let revalidatedPulseExistence = true;
  if (peakIndices.length >= 2 && signal.length > 0 && fps > 0) {
    // Expected IBI at corrected HR
    const expectedIbiMs = 60000 / correctedHr;
    // With half-rate detection, actual IBIs would be ~2x expected
    // After correction, we expect to find some peaks at half the detected spacing
    const msPerSample = 1000 / fps;
    const avgIbiMs = peakIndices.length > 1 
      ? ((peakIndices[peakIndices.length - 1] - peakIndices[0]) * msPerSample) / (peakIndices.length - 1)
      : 0;
    
    // The detected IBI should be roughly 2x the corrected expected IBI (±20%)
    if (avgIbiMs > 0) {
      const ratio = avgIbiMs / expectedIbiMs;
      revalidatedPulseExistence = ratio >= 1.6 && ratio <= 2.4; // Expect ratio ~2
    }
  }

  // Revalidate consistency with frequency domain
  const revalidatedConsistency = Math.abs(correctedHr - hrFrequencyDomain) <= 10;

  console.log(`🔄 [A4_SUBHARMONIC] Half-rate correction applied:`, {
    originalTimeDomain: hrTimeDomain.toFixed(0),
    originalFreqDomain: hrFrequencyDomain.toFixed(0),
    correctedHr: correctedHr.toFixed(0),
    revalidatedPulseExistence,
    revalidatedConsistency,
    logReason: 'hr_subharmonic_corrected'
  });

  return {
    correctionApplied: true,
    originalHrTimeDomain: hrTimeDomain,
    originalHrFrequencyDomain: hrFrequencyDomain,
    correctedHr,
    reason: `subharmonic_corrected_${hrTimeDomain.toFixed(0)}_to_${correctedHr.toFixed(0)}_freq_domain_${hrFrequencyDomain.toFixed(0)}`,
    logReason: 'hr_subharmonic_corrected',
    revalidatedPulseExistence,
    revalidatedConsistency
  };
}

/**
 * Check if a given HR value might be a subharmonic (half-rate)
 * Useful for pre-screening before full correction
 */
export function isLikelySubharmonic(
  hrTimeDomain: number,
  hrFrequencyDomain: number
): boolean {
  if (hrTimeDomain >= SUBHARMONIC_THRESHOLDS.MAX_TIME_DOMAIN_HR_FOR_CHECK) {
    return false;
  }
  
  const expectedFreqDomainHr = 2 * hrTimeDomain;
  return hrFrequencyDomain >= (expectedFreqDomainHr - SUBHARMONIC_THRESHOLDS.FREQ_DOMAIN_TOLERANCE_BPM);
}
