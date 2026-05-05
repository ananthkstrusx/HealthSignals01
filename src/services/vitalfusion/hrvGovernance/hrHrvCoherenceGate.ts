/**
 * B4: HR–HRV Physiological Coherence Gate
 * id: spectrasense.hrv.hr_coherence
 * role: system
 * stage: final_validation
 * applies_to: [HRV]
 * 
 * Fixes: HRV shown when HR is artificially high or low
 * 
 * inputs_required: [HR_candidate]
 * 
 * Rule:
 *   forbid_if:
 *     - HR_candidate > 90 AND HRV_high == true
 *     - HR_candidate < 45 AND HRV_low == true
 * 
 * on_violation:
 *   - suppress_hrv
 * 
 * log_reason: hrv_hr_incoherent
 */

export interface HRHRVCoherenceResult {
  passed: boolean;
  hrCandidate: number;
  hrvValue: number;
  hrvCategory: 'low' | 'normal' | 'high';
  incoherenceType: string | null;
  reason: string;
  logReason: string;
}

export const HR_HRV_COHERENCE_THRESHOLDS = {
  // HR thresholds for coherence check
  HIGH_HR_THRESHOLD: 90,   // Above this, high HRV is incoherent
  LOW_HR_THRESHOLD: 45,    // Below this, low HRV is incoherent
  
  // HRV (RMSSD) thresholds for categorization
  HRV_HIGH_THRESHOLD_MS: 60,   // RMSSD > 60ms is "high"
  HRV_LOW_THRESHOLD_MS: 20     // RMSSD < 20ms is "low"
};

/**
 * Classify HRV value into low/normal/high category
 */
export function classifyHRV(hrvRmssdMs: number): 'low' | 'normal' | 'high' {
  if (hrvRmssdMs < HR_HRV_COHERENCE_THRESHOLDS.HRV_LOW_THRESHOLD_MS) {
    return 'low';
  }
  if (hrvRmssdMs > HR_HRV_COHERENCE_THRESHOLDS.HRV_HIGH_THRESHOLD_MS) {
    return 'high';
  }
  return 'normal';
}

/**
 * Validate physiological coherence between HR and HRV
 * 
 * Physiological facts:
 * - High HR (>90 bpm) with high HRV is incoherent: 
 *   During sympathetic activation (high HR), vagal tone drops → HRV drops
 *   
 * - Low HR (<45 bpm) with low HRV is incoherent:
 *   During rest (low HR), vagal tone is high → HRV should be moderate/high
 *   (Exception: athletic bradycardia with high HRV, but low HRV with low HR suggests artifact)
 */
export function validateHRHRVCoherence(
  hrCandidate: number,
  hrvRmssdMs: number
): HRHRVCoherenceResult {
  const hrvCategory = classifyHRV(hrvRmssdMs);
  
  // Check incoherence rules
  let incoherenceType: string | null = null;
  let passed = true;

  // Rule 1: High HR with high HRV is physiologically incoherent
  if (hrCandidate > HR_HRV_COHERENCE_THRESHOLDS.HIGH_HR_THRESHOLD && hrvCategory === 'high') {
    incoherenceType = 'high_hr_high_hrv';
    passed = false;
  }

  // Rule 2: Low HR with low HRV is physiologically incoherent
  if (hrCandidate < HR_HRV_COHERENCE_THRESHOLDS.LOW_HR_THRESHOLD && hrvCategory === 'low') {
    incoherenceType = 'low_hr_low_hrv';
    passed = false;
  }

  let reason: string;
  if (!passed) {
    reason = `hr_hrv_incoherent_${incoherenceType}_hr_${hrCandidate.toFixed(0)}_hrv_${hrvRmssdMs.toFixed(0)}ms`;
    console.log(`🚫 [B4_HR_HRV_COHERENCE] ${reason}`);
  } else {
    reason = `hr_hrv_coherent_hr_${hrCandidate.toFixed(0)}_hrv_${hrvRmssdMs.toFixed(0)}ms_${hrvCategory}`;
    console.log(`✅ [B4_HR_HRV_COHERENCE] Coherent: HR=${hrCandidate.toFixed(0)}, HRV=${hrvRmssdMs.toFixed(0)}ms (${hrvCategory})`);
  }

  return {
    passed,
    hrCandidate,
    hrvValue: hrvRmssdMs,
    hrvCategory,
    incoherenceType,
    reason,
    logReason: passed ? 'hrv_hr_coherent' : 'hrv_hr_incoherent'
  };
}
