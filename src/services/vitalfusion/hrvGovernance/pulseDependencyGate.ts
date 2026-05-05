/**
 * B1: HRV Pulse Dependency Gate (NON-NEGOTIABLE)
 * id: spectrasense.hrv.pulse_dependency
 * role: system
 * stage: pre_estimation
 * applies_to: [HRV]
 * 
 * Rule:
 *   require:
 *     - hr_pulse_proven == true
 * 
 * on_violation:
 *   - suppress_hrv
 * 
 * log_reason: hrv_blocked_no_pulse
 */

export interface HRVPulseDependencyResult {
  passed: boolean;
  hrPulseProven: boolean;
  reason: string;
  logReason: string;
}

/**
 * Validate that HR pulse has been proven before allowing HRV calculation
 * 
 * This is NON-NEGOTIABLE: HRV is mathematically meaningless without
 * proven cardiac pulse existence. If we can't prove the pulse exists,
 * we cannot compute inter-beat intervals reliably.
 */
export function validateHRVPulseDependency(
  hrPulseProven: boolean
): HRVPulseDependencyResult {
  if (!hrPulseProven) {
    console.log('🚫 [B1_HRV_PULSE_DEPENDENCY] HRV blocked: HR pulse not proven');
    return {
      passed: false,
      hrPulseProven: false,
      reason: 'hrv_blocked_pulse_existence_not_proven',
      logReason: 'hrv_blocked_no_pulse'
    };
  }

  console.log('✅ [B1_HRV_PULSE_DEPENDENCY] HRV allowed: HR pulse proven');
  return {
    passed: true,
    hrPulseProven: true,
    reason: 'hrv_allowed_pulse_proven',
    logReason: 'hrv_pulse_dependency_passed'
  };
}
