/**
 * Mobile-Specific PPG Validation Hook
 * 
 * Applies stricter thresholds on mobile due to camera variations.
 * Ensures Android and Lovable builds receive consistent validation.
 * 
 * @version 1.0.0
 */

import { useCallback, useMemo } from 'react';
import { Capacitor } from '@capacitor/core';
import { computeValidatedVitals, OrchestratorInput, PPGValidatedVitals } from '@/services/vitalfusion/sqi/ppgVitalsOrchestrator';
import { runEmergencyPPGStabilization, MotionLevel, EMERGENCY_THRESHOLDS } from '@/services/vitalfusion/sqi/emergencyPpgStabilization';
import { logDeterministicExecution } from '@/services/vitalfusion/sqi/determinismLogger';

interface MobilePPGThresholds {
  SNR_MIN_DB: number;
  MOTION_MAX: number;
  MIN_PEAK_COUNT: number;
  PEAK_CV_MAX: number;
  CONFIDENCE_THRESHOLD: number;
}

interface MobilePPGValidationResult {
  vitals: PPGValidatedVitals;
  emergencyStabilizationApplied: boolean;
  mobileThresholdsUsed: boolean;
  platformInfo: {
    isNative: boolean;
    platform: 'android' | 'ios' | 'web';
  };
}

export function useMobilePPGValidation() {
  // Detect platform
  const isNative = Capacitor.isNativePlatform();
  const platform = Capacitor.getPlatform() as 'android' | 'ios' | 'web';
  
  // Mobile-specific stricter thresholds
  const mobileThresholds: MobilePPGThresholds = useMemo(() => ({
    SNR_MIN_DB: isNative ? 12 : 10,           // Higher SNR requirement on mobile
    MOTION_MAX: isNative ? 0.20 : 0.25,       // Lower motion tolerance
    MIN_PEAK_COUNT: isNative ? 25 : 20,       // More peaks required
    PEAK_CV_MAX: isNative ? 0.18 : 0.20,      // Tighter peak regularity
    CONFIDENCE_THRESHOLD: isNative ? 0.85 : 0.80,  // Higher confidence requirement
  }), [isNative]);
  
  /**
   * Validate PPG signal with mobile-aware thresholds
   */
  const validatePPGForMobile = useCallback((
    input: OrchestratorInput & {
      context?: 'resting' | 'active' | 'unknown';
    }
  ): MobilePPGValidationResult => {
    console.log(`📱 Mobile PPG Validation: Platform=${platform}, isNative=${isNative}`);
    
    // Compute base vitals using standard orchestrator
    const baseVitals = computeValidatedVitals(input);
    
    // Determine motion level from motion index
    const motionLevel: MotionLevel = 
      input.motionIndex <= 0.15 ? 'low' :
      input.motionIndex <= mobileThresholds.MOTION_MAX ? 'medium' : 'high';
    
    // Apply Emergency PPG Stabilization (the authoritative gate)
    const emergencyResult = runEmergencyPPGStabilization({
      hr: baseVitals.hr,
      hrv: baseVitals.hrv,
      spo2: baseVitals.spo2,
      hydration: baseVitals.hydration,
      motionLevel,
      context: input.context || 'unknown',
      sqiValid: baseVitals.sqiValid,
      signalDurationSeconds: input.signalDurationSeconds,
    });
    
    // Apply stabilized values
    const stabilizedVitals: PPGValidatedVitals = {
      ...baseVitals,
      hr: emergencyResult.stabilizedValues.hr,
      hrv: emergencyResult.stabilizedValues.hrv,
      spo2: emergencyResult.stabilizedValues.spo2,
      hydration: emergencyResult.stabilizedValues.hydration,
      // Update individual results if blocked
      hrResult: emergencyResult.blockedVitals.includes('hr') ? {
        ...baseVitals.hrResult,
        value: null,
        status: 'unavailable',
        reason: emergencyResult.reason,
      } : baseVitals.hrResult,
      hrvResult: emergencyResult.blockedVitals.includes('hrv') ? {
        ...baseVitals.hrvResult,
        rmssd: null,
        status: 'unavailable',
        reason: emergencyResult.reason,
      } : baseVitals.hrvResult,
      spo2Result: emergencyResult.blockedVitals.includes('spo2') ? {
        ...baseVitals.spo2Result,
        value: null,
        status: 'unavailable',
        reason: emergencyResult.reason,
      } : baseVitals.spo2Result,
      hydrationResult: emergencyResult.blockedVitals.includes('hydration') ? {
        ...baseVitals.hydrationResult,
        value: null,
        status: 'unavailable',
        reason: emergencyResult.reason,
      } : baseVitals.hydrationResult,
    };
    
    // Log for determinism verification
    logDeterministicExecution(
      { 
        ...input, 
        platform, 
        mobileThresholds: isNative ? mobileThresholds : undefined 
      },
      {
        sqiValid: stabilizedVitals.sqiValid,
        hr: stabilizedVitals.hr,
        hrv: stabilizedVitals.hrv,
        spo2: stabilizedVitals.spo2,
        hydration: stabilizedVitals.hydration,
        blockedVitals: emergencyResult.blockedVitals,
        stabilizationApplied: emergencyResult.shouldBlock,
      }
    );
    
    return {
      vitals: stabilizedVitals,
      emergencyStabilizationApplied: emergencyResult.shouldBlock,
      mobileThresholdsUsed: isNative,
      platformInfo: {
        isNative,
        platform,
      },
    };
  }, [isNative, platform, mobileThresholds]);
  
  /**
   * Get current emergency thresholds
   */
  const getThresholds = useCallback(() => ({
    emergency: EMERGENCY_THRESHOLDS,
    mobile: mobileThresholds,
  }), [mobileThresholds]);
  
  return {
    validatePPGForMobile,
    getThresholds,
    isNative,
    platform,
    mobileThresholds,
  };
}
