/**
 * Baseline Sanity Clamp
 * id: spectrasense.pulse.baseline_sanity_clamp
 * role: system
 * stage: pre_estimation
 * applies_to: [HR]
 * 
 * Problem fixed: Rare leaks when baseline exists
 * 
 * Precondition:
 *   baseline_status: VALID
 * 
 * Rule:
 *   forbid_if:
 *     - abs(HR_candidate - HR_baseline) > 20
 * 
 * on_violation:
 *   - suppress_hr_estimation
 * log_reason: pulse_exceeds_physiological_limit
 */

export interface BaselineSanityClampResult {
  passed: boolean;
  suppressed: boolean;
  hrCandidate: number;
  hrBaseline: number | null;
  baselineValid: boolean;
  deviation: number;
  maxAllowedDeviation: number;
  reason: string;
  logReason: string;
}

export const MAX_BASELINE_DEVIATION_BPM = 20;

/**
 * Final backstop: Clamp HR to within ±20 bpm of baseline
 * This catches any HR that slipped through other governors
 * 
 * CRITICAL: When baseline exists and is valid, HR deviations > 20 bpm
 * are SUPPRESSED (not clamped) - silence is better than lying
 */
export function applyBaselineSanityClamp(
  hrCandidate: number,
  hrBaseline: number | null,
  baselineValid: boolean = true,
  maxDeviation: number = MAX_BASELINE_DEVIATION_BPM
): BaselineSanityClampResult {
  // No baseline available - pass through with physiological range check only
  if (!hrBaseline || hrBaseline <= 0 || !baselineValid) {
    // Still check physiological range (40-200 bpm)
    const inPhysiologicalRange = hrCandidate >= 40 && hrCandidate <= 200;
    
    return {
      passed: inPhysiologicalRange,
      suppressed: !inPhysiologicalRange,
      hrCandidate,
      hrBaseline: null,
      baselineValid: false,
      deviation: 0,
      maxAllowedDeviation: maxDeviation,
      reason: inPhysiologicalRange 
        ? 'no_baseline_using_physiological_range_40_200'
        : `hr_${hrCandidate}_outside_physiological_range_40_200`,
      logReason: inPhysiologicalRange 
        ? 'baseline_sanity_no_baseline'
        : 'pulse_exceeds_physiological_limit'
    };
  }
  
  const deviation = Math.abs(hrCandidate - hrBaseline);
  const passed = deviation <= maxDeviation;
  
  let reason: string;
  if (passed) {
    reason = `hr_${hrCandidate.toFixed(0)}_within_${maxDeviation}bpm_of_baseline_${hrBaseline}`;
  } else {
    reason = `hr_${hrCandidate.toFixed(0)}_exceeds_${maxDeviation}bpm_from_baseline_${hrBaseline}_deviation_${deviation.toFixed(0)}`;
  }
  
  if (!passed) {
    console.log(`🚫 [BASELINE_SANITY_CLAMP] HR ${hrCandidate.toFixed(0)} bpm, baseline ${hrBaseline} bpm, deviation ${deviation.toFixed(0)} > ${maxDeviation} - SUPPRESSED`);
  } else {
    console.log(`✅ [BASELINE_SANITY_CLAMP] HR ${hrCandidate.toFixed(0)} bpm within ±${maxDeviation} of baseline ${hrBaseline} bpm`);
  }
  
  return {
    passed,
    suppressed: !passed,
    hrCandidate,
    hrBaseline,
    baselineValid: true,
    deviation,
    maxAllowedDeviation: maxDeviation,
    reason,
    logReason: passed ? 'baseline_sanity_passed' : 'pulse_exceeds_physiological_limit'
  };
}
