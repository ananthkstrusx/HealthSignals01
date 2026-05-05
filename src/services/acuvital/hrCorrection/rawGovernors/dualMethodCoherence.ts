/**
 * Dual-Method Coherence
 * id: spectrasense.pulse.dual_method_coherence
 * role: system
 * stage: pre_estimation
 * applies_to: [HR]
 * 
 * Problem fixed: Stable but wrong spectral peaks
 * 
 * Rule:
 *   require:
 *     - abs(HR_time_domain - HR_frequency_domain) <= 8
 * 
 * inputs_required: [HR_time_domain, HR_frequency_domain]
 * 
 * on_violation:
 *   - suppress_hr_estimation
 * log_reason: pulse_method_disagreement
 */

export interface DualMethodCoherenceResult {
  passed: boolean;
  hrTimeDomain: number;
  hrFrequencyDomain: number;
  difference: number;
  maxAllowedDifference: number;
  reason: string;
  logReason: string;
}

export const DUAL_METHOD_THRESHOLD_BPM = 8;

/**
 * Check if time-domain and frequency-domain HR estimates agree
 * Disagreement indicates that one method has locked onto an artifact
 */
export function checkDualMethodCoherence(
  hrTimeDomain: number,
  hrFrequencyDomain: number,
  maxDifference: number = DUAL_METHOD_THRESHOLD_BPM
): DualMethodCoherenceResult {
  // Validate inputs
  if (hrTimeDomain <= 0 || hrFrequencyDomain <= 0) {
    return {
      passed: false,
      hrTimeDomain,
      hrFrequencyDomain,
      difference: Math.abs(hrTimeDomain - hrFrequencyDomain),
      maxAllowedDifference: maxDifference,
      reason: `invalid_hr_values_time_${hrTimeDomain}_freq_${hrFrequencyDomain}`,
      logReason: 'pulse_method_disagreement'
    };
  }
  
  const difference = Math.abs(hrTimeDomain - hrFrequencyDomain);
  const passed = difference <= maxDifference;
  
  let reason: string;
  if (passed) {
    reason = `methods_agree_time_${hrTimeDomain.toFixed(0)}_freq_${hrFrequencyDomain.toFixed(0)}_diff_${difference.toFixed(1)}_<=_${maxDifference}`;
  } else {
    reason = `methods_disagree_time_${hrTimeDomain.toFixed(0)}_freq_${hrFrequencyDomain.toFixed(0)}_diff_${difference.toFixed(1)}_>_${maxDifference}`;
  }
  
  if (!passed) {
    console.log(`🚫 [DUAL_METHOD_COHERENCE] Time=${hrTimeDomain.toFixed(0)} bpm, Freq=${hrFrequencyDomain.toFixed(0)} bpm, diff=${difference.toFixed(1)} > ${maxDifference}`);
  } else {
    console.log(`✅ [DUAL_METHOD_COHERENCE] Time=${hrTimeDomain.toFixed(0)} bpm ≈ Freq=${hrFrequencyDomain.toFixed(0)} bpm (±${difference.toFixed(1)})`);
  }
  
  return {
    passed,
    hrTimeDomain,
    hrFrequencyDomain,
    difference,
    maxAllowedDifference: maxDifference,
    reason,
    logReason: passed ? 'pulse_methods_coherent' : 'pulse_method_disagreement'
  };
}
