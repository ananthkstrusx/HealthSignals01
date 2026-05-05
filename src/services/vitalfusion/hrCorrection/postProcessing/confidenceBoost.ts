/**
 * Confidence-Gated Emergency Floor (MODULE 5) - EMERGENCY FIX
 * Fixed +10 BPM boost for residual underestimation in high-confidence scans
 * Addresses systematic harmonic-lock failure
 */

import type { ConfidenceBoostResult, HRCorrectionLog } from './types';

// Emergency floor boost session tracking
let boostAppliedThisSession = false;

const BOOST_CONDITIONS = {
  MIN_SIGNAL_QUALITY: 0.8,
  MAX_MOTION_SCORE: 0.3,
  MIN_PEAK_REGULARITY: 0.7,
  HR_THRESHOLD: 65,
  FIXED_BOOST: 10 // Fixed +10 BPM emergency floor
};

/**
 * Apply fixed +10 BPM emergency floor boost when safe conditions are met
 * CRITICAL: Max one boost per session to prevent over-correction
 */
export function applyConfidenceBoost(
  hrTemporalCorrected: number,
  signalQualityIndex: number,
  motionScore: number,
  peakRegularityScore: number,
  logs: HRCorrectionLog[]
): ConfidenceBoostResult {
  const conditionsMet: string[] = [];
  const conditionsFailed: string[] = [];

  // Check if already boosted this session
  if (boostAppliedThisSession) {
    conditionsFailed.push('Boost already applied this session (max 1 per session)');
    return {
      hr_original: hrTemporalCorrected,
      hr_boosted: hrTemporalCorrected,
      boost_applied: false,
      boost_amount: 0,
      conditions_met: conditionsMet,
      conditions_failed: conditionsFailed
    };
  }

  // Check condition 1: Signal quality >= 0.8
  if (signalQualityIndex >= BOOST_CONDITIONS.MIN_SIGNAL_QUALITY) {
    conditionsMet.push(`Signal quality (${signalQualityIndex.toFixed(2)}) >= ${BOOST_CONDITIONS.MIN_SIGNAL_QUALITY}`);
  } else {
    conditionsFailed.push(`Signal quality (${signalQualityIndex.toFixed(2)}) < ${BOOST_CONDITIONS.MIN_SIGNAL_QUALITY}`);
  }

  // Check condition 2: Motion score <= threshold
  if (motionScore <= BOOST_CONDITIONS.MAX_MOTION_SCORE) {
    conditionsMet.push(`Motion score (${motionScore.toFixed(2)}) <= ${BOOST_CONDITIONS.MAX_MOTION_SCORE}`);
  } else {
    conditionsFailed.push(`Motion score (${motionScore.toFixed(2)}) > ${BOOST_CONDITIONS.MAX_MOTION_SCORE}`);
  }

  // Check condition 3: Peak regularity high
  if (peakRegularityScore >= BOOST_CONDITIONS.MIN_PEAK_REGULARITY) {
    conditionsMet.push(`Peak regularity (${peakRegularityScore.toFixed(2)}) >= ${BOOST_CONDITIONS.MIN_PEAK_REGULARITY}`);
  } else {
    conditionsFailed.push(`Peak regularity (${peakRegularityScore.toFixed(2)}) < ${BOOST_CONDITIONS.MIN_PEAK_REGULARITY}`);
  }

  // Check condition 4: HR < 65 BPM (underestimation threshold)
  if (hrTemporalCorrected < BOOST_CONDITIONS.HR_THRESHOLD) {
    conditionsMet.push(`HR (${hrTemporalCorrected.toFixed(1)}) < ${BOOST_CONDITIONS.HR_THRESHOLD} BPM`);
  } else {
    conditionsFailed.push(`HR (${hrTemporalCorrected.toFixed(1)}) >= ${BOOST_CONDITIONS.HR_THRESHOLD} BPM`);
  }

  // All conditions must be met for boost
  const shouldBoost = conditionsFailed.length === 0;

  let boostAmount = 0;
  let hrBoosted = hrTemporalCorrected;

  if (shouldBoost) {
    // FIXED +10 BPM emergency floor boost
    boostAmount = BOOST_CONDITIONS.FIXED_BOOST;
    hrBoosted = hrTemporalCorrected + boostAmount;
    
    // Mark session as boosted (max 1 per session)
    boostAppliedThisSession = true;

    // Log the boost
    logs.push({
      timestamp: Date.now(),
      hr_before: hrTemporalCorrected,
      hr_after: hrBoosted,
      correction_module: 'emergency_floor',
      correction_reason: `Applied FIXED +${boostAmount} BPM emergency floor (all conditions met)`,
      confidence_before: signalQualityIndex,
      confidence_after: signalQualityIndex,
      metadata: {
        conditions_met: conditionsMet,
        boost_amount: boostAmount,
        emergency_floor: true
      }
    });
  }

  return {
    hr_original: hrTemporalCorrected,
    hr_boosted: Math.round(hrBoosted * 10) / 10,
    boost_applied: shouldBoost,
    boost_amount: boostAmount,
    conditions_met: conditionsMet,
    conditions_failed: conditionsFailed
  };
}

/**
 * Reset boost session state (call at start of new scan)
 */
export function resetBoostSession(): void {
  boostAppliedThisSession = false;
}
