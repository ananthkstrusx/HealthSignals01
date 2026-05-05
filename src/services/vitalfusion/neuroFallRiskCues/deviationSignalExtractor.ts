/**
 * Deviation Signal Extractor
 * id: neuro.fall_risk.deviation_signals
 * 
 * Extracts 7 neuro-motor deviation signals from camera analytics.
 * 
 * SIGNALS:
 * - gait_variability_trend
 * - step_asymmetry
 * - posture_sway_trend
 * - turn_hesitation
 * - sit_stand_latency_change
 * - recovery_delay_after_imbalance
 * - cognitive_motor_decoupling
 * 
 * CONSTRAINT: no_single_signal_triggers
 */

import type { CameraSource, NeuroMotorDeviations, CameraAnalyticsResult } from './types';
import { FALL_RISK_GOVERNOR_IDS } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// DEVIATION SIGNAL EXTRACTOR
// ═══════════════════════════════════════════════════════════════════════════

export class DeviationSignalExtractor {
  
  /**
   * Extract neuro-motor deviation signals from camera analytics
   */
  extract(
    cameraAnalytics: CameraAnalyticsResult,
    source: CameraSource
  ): NeuroMotorDeviations {
    const motion = cameraAnalytics.motionDetection;
    const activity = cameraAnalytics.activityRecognition;
    
    const deviations: NeuroMotorDeviations = {
      gaitVariabilityTrend: this.computeGaitVariability(motion),
      stepAsymmetry: this.computeStepAsymmetry(motion),
      posturalSwayTrend: this.computePosturalSway(motion),
      turnHesitation: this.computeTurnHesitation(activity),
      sitStandLatencyChange: this.computeSitStandLatency(activity),
      recoveryDelayAfterImbalance: this.computeRecoveryDelay(motion),
      cognitiveMotorDecoupling: this.computeCognitiveMotorDecoupling(activity),
      source,
      timestamp: new Date().toISOString(),
    };
    
    console.log(`[${FALL_RISK_GOVERNOR_IDS.DEVIATION_SIGNALS}] Deviations extracted: gait=${deviations.gaitVariabilityTrend.toFixed(2)}, sway=${deviations.posturalSwayTrend.toFixed(2)}, asymmetry=${deviations.stepAsymmetry.toFixed(2)}`);
    
    return deviations;
  }
  
  /**
   * Compute gait variability trend from motion data
   * Higher value = more variability (worse)
   */
  private computeGaitVariability(motion?: CameraAnalyticsResult['motionDetection']): number {
    if (!motion) return 0;
    
    // Use movement intensity variability as proxy for gait variability
    // Normalize to 0-1 range
    const intensity = motion.movementIntensity;
    const confidence = motion.confidence;
    
    // Low confidence reduces the signal
    if (confidence < 0.5) return 0;
    
    // Higher intensity with lower confidence suggests more erratic movement
    const variabilityScore = intensity * (1 - confidence * 0.5);
    
    return Math.min(1, Math.max(0, variabilityScore));
  }
  
  /**
   * Compute step asymmetry from motion data
   * Higher value = more asymmetry (worse)
   */
  private computeStepAsymmetry(motion?: CameraAnalyticsResult['motionDetection']): number {
    if (!motion) return 0;
    
    // Direction changes can indicate asymmetric gait
    const directionScore = motion.direction === 'erratic' ? 0.6 : 
                           motion.direction === 'variable' ? 0.3 : 0.1;
    
    // Weight by confidence
    return directionScore * motion.confidence;
  }
  
  /**
   * Compute postural sway trend from motion data
   * Higher value = more sway (worse)
   */
  private computePosturalSway(motion?: CameraAnalyticsResult['motionDetection']): number {
    if (!motion) return 0;
    
    // Low movement intensity with erratic direction suggests postural sway
    if (motion.movementIntensity < 0.3 && motion.direction !== 'stationary') {
      return 0.5 * motion.confidence;
    }
    
    // High movement intensity doesn't indicate postural sway
    if (motion.movementIntensity > 0.6) return 0;
    
    return motion.movementIntensity * 0.3;
  }
  
  /**
   * Compute turn hesitation from activity data
   * Higher value = more hesitation (worse)
   */
  private computeTurnHesitation(activity?: CameraAnalyticsResult['activityRecognition']): number {
    if (!activity) return 0;
    
    // Activities involving turning with low confidence suggest hesitation
    const turningActivities = ['turning', 'pivoting', 'changing_direction'];
    const isTurning = turningActivities.some(a => 
      activity.currentActivity.toLowerCase().includes(a)
    );
    
    if (!isTurning) return 0;
    
    // Lower confidence during turning = more hesitation
    return (1 - activity.confidence) * 0.8;
  }
  
  /**
   * Compute sit-stand latency change from activity data
   * Higher value = longer latency (worse)
   */
  private computeSitStandLatency(activity?: CameraAnalyticsResult['activityRecognition']): number {
    if (!activity) return 0;
    
    // Check if activity involves sit-stand transition
    const sitStandActivities = ['sitting_down', 'standing_up', 'sit_to_stand', 'stand_to_sit'];
    const isSitStand = sitStandActivities.some(a => 
      activity.currentActivity.toLowerCase().includes(a) ||
      activity.currentActivity.toLowerCase().includes('sit') ||
      activity.currentActivity.toLowerCase().includes('stand')
    );
    
    if (!isSitStand) return 0;
    
    // Longer duration during sit-stand = higher latency
    // Normalize: typical sit-stand is 2-3 seconds, >5 seconds is concerning
    const normalizedLatency = Math.min(1, activity.duration / 5000);
    
    return normalizedLatency * activity.confidence;
  }
  
  /**
   * Compute recovery delay after imbalance from motion data
   * Higher value = slower recovery (worse)
   */
  private computeRecoveryDelay(motion?: CameraAnalyticsResult['motionDetection']): number {
    if (!motion) return 0;
    
    // High intensity followed by continued erratic motion suggests slow recovery
    if (motion.movementIntensity > 0.7 && motion.direction === 'erratic') {
      return 0.6 * motion.confidence;
    }
    
    // Medium intensity with variable direction
    if (motion.movementIntensity > 0.4 && motion.direction === 'variable') {
      return 0.3 * motion.confidence;
    }
    
    return 0;
  }
  
  /**
   * Compute cognitive-motor decoupling from activity data
   * Higher value = more decoupling (worse)
   */
  private computeCognitiveMotorDecoupling(activity?: CameraAnalyticsResult['activityRecognition']): number {
    if (!activity) return 0;
    
    // If assisted movement, this may indicate cognitive-motor issues
    if (activity.assistedMovement) {
      return 0.5;
    }
    
    // Very low confidence across activities suggests disconnection
    if (activity.confidence < 0.3) {
      return 0.4;
    }
    
    // Normal activities with good confidence = no decoupling
    return 0;
  }
  
  /**
   * Get summary of extracted signals
   */
  getSummary(deviations: NeuroMotorDeviations): string {
    const signals = [
      { name: 'gait_variability', value: deviations.gaitVariabilityTrend },
      { name: 'step_asymmetry', value: deviations.stepAsymmetry },
      { name: 'postural_sway', value: deviations.posturalSwayTrend },
      { name: 'turn_hesitation', value: deviations.turnHesitation },
      { name: 'sit_stand_latency', value: deviations.sitStandLatencyChange },
      { name: 'recovery_delay', value: deviations.recoveryDelayAfterImbalance },
      { name: 'cognitive_motor_decoupling', value: deviations.cognitiveMotorDecoupling },
    ];
    
    const elevated = signals.filter(s => s.value > 0.3);
    
    if (elevated.length === 0) {
      return 'All signals within normal range';
    }
    
    return `Elevated: ${elevated.map(s => `${s.name}=${s.value.toFixed(2)}`).join(', ')}`;
  }
}
