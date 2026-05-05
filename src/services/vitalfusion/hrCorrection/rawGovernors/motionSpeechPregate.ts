/**
 * Motion & Speech Pre-Gate
 * id: spectrasense.pulse.motion_speech_pregate
 * role: system
 * stage: raw_signal_processing
 * applies_to: [HR]
 * 
 * Problem fixed: Motion/talking faking periodicity
 * 
 * Rule:
 *   forbid_if:
 *     - motion_score > threshold
 *     - speech_detected == true
 * 
 * inputs_required: [motion_score, speech_detected]
 * 
 * on_violation:
 *   - suppress_hr_estimation
 * log_reason: pulse_invalidated_by_motion_or_speech
 */

export interface MotionSpeechPregateResult {
  passed: boolean;
  motionScore: number;
  motionThreshold: number;
  motionPassed: boolean;
  speechDetected: boolean;
  speechPassed: boolean;
  reason: string;
  logReason: string;
}

export const MOTION_THRESHOLD = 0.5;

/**
 * Check if motion and speech levels are acceptable for HR estimation
 * High motion or active speech can create periodic artifacts that mimic HR
 */
export function checkMotionSpeechPregate(
  motionScore: number,
  speechDetected: boolean,
  motionThreshold: number = MOTION_THRESHOLD
): MotionSpeechPregateResult {
  const motionPassed = motionScore <= motionThreshold;
  const speechPassed = !speechDetected;
  const passed = motionPassed && speechPassed;
  
  let reason: string;
  if (passed) {
    reason = `conditions_acceptable_motion_${motionScore.toFixed(2)}_speech_${speechDetected}`;
  } else if (!motionPassed && !speechPassed) {
    reason = `motion_${motionScore.toFixed(2)}_>_${motionThreshold}_AND_speech_detected`;
  } else if (!motionPassed) {
    reason = `excessive_motion_${motionScore.toFixed(2)}_>_${motionThreshold}`;
  } else {
    reason = `speech_detected_invalidates_pulse`;
  }
  
  if (!passed) {
    console.log(`🚫 [MOTION_SPEECH_PREGATE] ${reason}`);
  } else {
    console.log(`✅ [MOTION_SPEECH_PREGATE] Motion=${motionScore.toFixed(2)} <= ${motionThreshold}, Speech=${speechDetected ? 'YES' : 'NO'}`);
  }
  
  return {
    passed,
    motionScore,
    motionThreshold,
    motionPassed,
    speechDetected,
    speechPassed,
    reason,
    logReason: passed ? 'motion_speech_clear' : 'pulse_invalidated_by_motion_or_speech'
  };
}
