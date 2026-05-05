/**
 * Suppression Guard
 * id: neuro.fall_risk.suppression
 * 
 * Prevents false-positive outputs by suppressing risk cues when:
 * - camera_motion_dominant (shaky camera, not patient movement)
 * - intentional_sitting_detected (not fall-related)
 * - staff_assist_present (supervised activity)
 * - insufficient_visibility
 */

import type { CameraAnalyticsResult, SuppressionContext } from './types';
import { FALL_RISK_GOVERNOR_IDS } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// SUPPRESSION RESULT
// ═══════════════════════════════════════════════════════════════════════════

export interface SuppressionResult {
  suppressed: boolean;
  reason?: string;
  logReason: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// SUPPRESSION GUARD
// ═══════════════════════════════════════════════════════════════════════════

export class SuppressionGuard {
  
  /**
   * Check if output should be suppressed
   */
  check(
    cameraAnalytics: CameraAnalyticsResult,
    context: SuppressionContext
  ): SuppressionResult {
    // Check camera motion dominant
    if (context.cameraMotionDominant) {
      console.log(`[${FALL_RISK_GOVERNOR_IDS.SUPPRESSION}] Suppressed: camera_motion_dominant`);
      return {
        suppressed: true,
        reason: 'camera_motion_dominant',
        logReason: 'neuro_fall_risk_suppressed',
      };
    }
    
    // Check intentional sitting
    if (context.intentionalSittingDetected) {
      console.log(`[${FALL_RISK_GOVERNOR_IDS.SUPPRESSION}] Suppressed: intentional_sitting_detected`);
      return {
        suppressed: true,
        reason: 'intentional_sitting_detected',
        logReason: 'neuro_fall_risk_suppressed',
      };
    }
    
    // Check staff assist present
    if (context.staffAssistPresent) {
      console.log(`[${FALL_RISK_GOVERNOR_IDS.SUPPRESSION}] Suppressed: staff_assist_present`);
      return {
        suppressed: true,
        reason: 'staff_assist_present',
        logReason: 'neuro_fall_risk_suppressed',
      };
    }
    
    // Check insufficient visibility
    if (context.insufficientVisibility) {
      console.log(`[${FALL_RISK_GOVERNOR_IDS.SUPPRESSION}] Suppressed: insufficient_visibility`);
      return {
        suppressed: true,
        reason: 'insufficient_visibility',
        logReason: 'neuro_fall_risk_suppressed',
      };
    }
    
    // Additional checks from camera analytics
    const analyticsSuppressionResult = this.checkCameraAnalytics(cameraAnalytics);
    if (analyticsSuppressionResult.suppressed) {
      return analyticsSuppressionResult;
    }
    
    // No suppression needed
    console.log(`[${FALL_RISK_GOVERNOR_IDS.SUPPRESSION}] Suppression check: passed`);
    return {
      suppressed: false,
      logReason: 'neuro_fall_risk_not_suppressed',
    };
  }
  
  /**
   * Additional suppression checks from camera analytics data
   */
  private checkCameraAnalytics(cameraAnalytics: CameraAnalyticsResult): SuppressionResult {
    // Check signal quality
    if (cameraAnalytics.signalQuality !== undefined && cameraAnalytics.signalQuality < 0.3) {
      console.log(`[${FALL_RISK_GOVERNOR_IDS.SUPPRESSION}] Suppressed: low_signal_quality (${cameraAnalytics.signalQuality.toFixed(2)})`);
      return {
        suppressed: true,
        reason: 'low_signal_quality',
        logReason: 'neuro_fall_risk_suppressed',
      };
    }
    
    // Check if person detected
    if (cameraAnalytics.presenceDetection && !cameraAnalytics.presenceDetection.personDetected) {
      console.log(`[${FALL_RISK_GOVERNOR_IDS.SUPPRESSION}] Suppressed: no_person_detected`);
      return {
        suppressed: true,
        reason: 'no_person_detected',
        logReason: 'neuro_fall_risk_suppressed',
      };
    }
    
    // Check presence confidence
    if (cameraAnalytics.presenceDetection && cameraAnalytics.presenceDetection.confidence < 0.5) {
      console.log(`[${FALL_RISK_GOVERNOR_IDS.SUPPRESSION}] Suppressed: low_presence_confidence`);
      return {
        suppressed: true,
        reason: 'low_presence_confidence',
        logReason: 'neuro_fall_risk_suppressed',
      };
    }
    
    // Check if assisted movement detected in activity
    if (cameraAnalytics.activityRecognition?.assistedMovement) {
      console.log(`[${FALL_RISK_GOVERNOR_IDS.SUPPRESSION}] Suppressed: assisted_movement_detected`);
      return {
        suppressed: true,
        reason: 'assisted_movement_detected',
        logReason: 'neuro_fall_risk_suppressed',
      };
    }
    
    return {
      suppressed: false,
      logReason: 'neuro_fall_risk_not_suppressed',
    };
  }
  
  /**
   * Build suppression context from camera analytics
   */
  buildContextFromAnalytics(cameraAnalytics: CameraAnalyticsResult): SuppressionContext {
    return {
      cameraMotionDominant: this.detectCameraMotion(cameraAnalytics),
      intentionalSittingDetected: this.detectIntentionalSitting(cameraAnalytics),
      staffAssistPresent: this.detectStaffAssist(cameraAnalytics),
      insufficientVisibility: this.detectInsufficientVisibility(cameraAnalytics),
    };
  }
  
  /**
   * Detect if camera motion is dominant (vs patient motion)
   */
  private detectCameraMotion(cameraAnalytics: CameraAnalyticsResult): boolean {
    // High motion intensity with low presence confidence suggests camera shake
    if (cameraAnalytics.motionDetection && cameraAnalytics.presenceDetection) {
      const highMotion = cameraAnalytics.motionDetection.movementIntensity > 0.8;
      const lowPresence = cameraAnalytics.presenceDetection.confidence < 0.4;
      return highMotion && lowPresence;
    }
    return false;
  }
  
  /**
   * Detect intentional sitting activity
   */
  private detectIntentionalSitting(cameraAnalytics: CameraAnalyticsResult): boolean {
    if (cameraAnalytics.activityRecognition) {
      const activity = cameraAnalytics.activityRecognition.currentActivity.toLowerCase();
      const sittingActivities = ['sitting', 'seated', 'resting', 'relaxing'];
      const isSitting = sittingActivities.some(a => activity.includes(a));
      const highConfidence = cameraAnalytics.activityRecognition.confidence > 0.7;
      return isSitting && highConfidence;
    }
    return false;
  }
  
  /**
   * Detect if staff is assisting
   */
  private detectStaffAssist(cameraAnalytics: CameraAnalyticsResult): boolean {
    // Multiple occupants with assisted movement suggests staff assist
    if (cameraAnalytics.presenceDetection && cameraAnalytics.activityRecognition) {
      const multipleOccupants = cameraAnalytics.presenceDetection.occupants > 1;
      const assistedMovement = cameraAnalytics.activityRecognition.assistedMovement ?? false;
      return multipleOccupants && assistedMovement;
    }
    return false;
  }
  
  /**
   * Detect insufficient visibility
   */
  private detectInsufficientVisibility(cameraAnalytics: CameraAnalyticsResult): boolean {
    // Low signal quality or no presence detected
    const lowQuality = (cameraAnalytics.signalQuality ?? 1) < 0.3;
    const noPresence = cameraAnalytics.presenceDetection?.personDetected === false;
    return lowQuality || noPresence;
  }
}
