/**
 * HR Calibration Layer
 * Per-device and per-user HR correction with learning capability
 */

import type { HRCalibrationProfile, HRFinalEstimate } from './types';

// In-memory calibration profiles (in production, persist to database)
const calibrationProfiles: Map<string, HRCalibrationProfile> = new Map();

// Default calibration parameters - neutralized to let affine personalization handle corrections
// The affine model (α × raw + β) from BPHRCalibrationWizard provides user-specific calibration
const DEFAULT_BIAS_OFFSET = 0; // Neutral - let personalization handle it
const DEFAULT_SCALE_FACTOR = 1.0; // Neutral - no scaling

/**
 * Get or create calibration profile for user/device
 */
export function getCalibrationProfile(
  userId?: string,
  deviceId?: string
): HRCalibrationProfile {
  const key = createProfileKey(userId, deviceId);
  
  if (calibrationProfiles.has(key)) {
    return calibrationProfiles.get(key)!;
  }
  
  // Return default profile
  return {
    userId,
    deviceId,
    biasOffset: DEFAULT_BIAS_OFFSET,
    scaleFactor: DEFAULT_SCALE_FACTOR,
    lastUpdated: Date.now(),
    sampleCount: 0,
    meanError: 0
  };
}

/**
 * Apply calibration to HR estimate
 */
export function applyCalibration(
  hrRaw: number,
  profile: HRCalibrationProfile
): number {
  // Apply multiplicative then additive correction
  const corrected = hrRaw * profile.scaleFactor + profile.biasOffset;
  
  // Clamp to physiological bounds
  return Math.max(30, Math.min(220, corrected));
}

/**
 * Update calibration profile with reference measurement
 * Called when user provides ground truth (e.g., from pulse oximeter)
 */
export function updateCalibration(
  userId: string | undefined,
  deviceId: string | undefined,
  estimatedHR: number,
  referenceHR: number
): HRCalibrationProfile {
  const key = createProfileKey(userId, deviceId);
  const existing = calibrationProfiles.get(key) || getCalibrationProfile(userId, deviceId);
  
  // Calculate error
  const error = referenceHR - estimatedHR;
  
  // Exponential moving average for learning
  const alpha = 0.2; // Learning rate
  
  // Update bias offset (additive correction)
  const newBiasOffset = existing.biasOffset + alpha * error;
  
  // Update scale factor if we have enough samples
  let newScaleFactor = existing.scaleFactor;
  if (existing.sampleCount > 5 && estimatedHR > 40) {
    const scaleError = referenceHR / estimatedHR;
    newScaleFactor = existing.scaleFactor + alpha * 0.1 * (scaleError - 1);
    newScaleFactor = Math.max(0.8, Math.min(1.3, newScaleFactor)); // Bounds
  }
  
  // Update mean error
  const newMeanError = (existing.meanError * existing.sampleCount + Math.abs(error)) / (existing.sampleCount + 1);
  
  const updatedProfile: HRCalibrationProfile = {
    userId,
    deviceId,
    biasOffset: Math.round(newBiasOffset * 10) / 10,
    scaleFactor: Math.round(newScaleFactor * 1000) / 1000,
    lastUpdated: Date.now(),
    sampleCount: existing.sampleCount + 1,
    meanError: Math.round(newMeanError * 10) / 10
  };
  
  calibrationProfiles.set(key, updatedProfile);
  
  console.log(`📊 HR Calibration updated for ${key}:`, updatedProfile);
  
  return updatedProfile;
}

/**
 * Reset calibration profile to defaults
 */
export function resetCalibration(userId?: string, deviceId?: string): void {
  const key = createProfileKey(userId, deviceId);
  calibrationProfiles.delete(key);
  console.log(`🔄 HR Calibration reset for ${key}`);
}

/**
 * Get all calibration statistics
 */
export function getCalibrationStats(): {
  profileCount: number;
  averageBiasOffset: number;
  averageScaleFactor: number;
  averageMeanError: number;
} {
  const profiles = Array.from(calibrationProfiles.values());
  
  if (profiles.length === 0) {
    return {
      profileCount: 0,
      averageBiasOffset: DEFAULT_BIAS_OFFSET,
      averageScaleFactor: DEFAULT_SCALE_FACTOR,
      averageMeanError: 0
    };
  }
  
  const totalBias = profiles.reduce((sum, p) => sum + p.biasOffset, 0);
  const totalScale = profiles.reduce((sum, p) => sum + p.scaleFactor, 0);
  const totalError = profiles.reduce((sum, p) => sum + p.meanError, 0);
  
  return {
    profileCount: profiles.length,
    averageBiasOffset: Math.round(totalBias / profiles.length * 10) / 10,
    averageScaleFactor: Math.round(totalScale / profiles.length * 1000) / 1000,
    averageMeanError: Math.round(totalError / profiles.length * 10) / 10
  };
}

/**
 * Create unique key for profile lookup
 */
function createProfileKey(userId?: string, deviceId?: string): string {
  return `${userId || 'anonymous'}_${deviceId || 'default'}`;
}

/**
 * Compute final HR estimate with all corrections
 */
export function computeFinalEstimate(
  hrFromFFT: number,
  fftConfidence: number,
  hrFromPeaks: number,
  peakConfidence: number,
  rollingBuffer: number[],
  profile: HRCalibrationProfile
): HRFinalEstimate {
  // Determine which method to use based on confidence
  let hrImmediate: number;
  let method: 'fft' | 'peaks' | 'fusion';
  
  if (fftConfidence > 0.6 && peakConfidence > 0.6) {
    // Both methods confident - use weighted fusion
    const totalConf = fftConfidence + peakConfidence;
    hrImmediate = (hrFromFFT * fftConfidence + hrFromPeaks * peakConfidence) / totalConf;
    method = 'fusion';
  } else if (fftConfidence > peakConfidence) {
    hrImmediate = hrFromFFT;
    method = 'fft';
  } else {
    hrImmediate = hrFromPeaks;
    method = 'peaks';
  }
  
  // Apply calibration
  const hrCorrected = applyCalibration(hrImmediate, profile);
  
  // Update rolling buffer and calculate 5-second average
  rollingBuffer.push(hrCorrected);
  
  // Keep only last 5 seconds worth of estimates (assuming ~1 estimate per second)
  while (rollingBuffer.length > 5) {
    rollingBuffer.shift();
  }
  
  const hrRolling5s = rollingBuffer.reduce((a, b) => a + b, 0) / rollingBuffer.length;
  
  // Combined confidence
  const confidence = Math.max(fftConfidence, peakConfidence);
  
  return {
    hr_immediate: Math.round(hrCorrected),
    hr_rolling5s: Math.round(hrRolling5s * 10) / 10,
    hr_corrected: Math.round(hrCorrected),
    confidence: Math.round(confidence * 100) / 100,
    method,
    calibrationApplied: true
  };
}
