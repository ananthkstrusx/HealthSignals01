/**
 * VitalFusion Adaptive Threshold System
 * Device-aware and environment-aware quality thresholds
 * 
 * Automatically adjusts CQI and component thresholds based on:
 * - Device manufacturer and model
 * - Environmental conditions
 * - Time of day
 * - Historical device performance
 */

import { secureLog } from '@/utils/secureLogger';
import { BiomarkerCQIThresholds, BIOMARKER_CQI_THRESHOLDS } from './cqiGating';

/** Device quality profile */
export interface DeviceQualityProfile {
  deviceId: string;
  manufacturer: string;
  model: string;
  expectedVpqRange: { min: number; max: number };
  expectedSnrRange: { min: number; max: number };
  noiseFloor: number;           // Baseline noise level
  sensorQuality: 'high' | 'medium' | 'low';
  thresholdMultiplier: number;  // Applied to base thresholds
  lastUpdated: string;
}

/** Environment quality profile */
export interface EnvironmentProfile {
  type: 'indoor' | 'outdoor' | 'low-light' | 'bright' | 'mixed';
  lightingStability: number;    // 0-1
  colorTemperature: number;     // Kelvin (2700-6500 typical)
  thresholdAdjustment: number;  // Added/subtracted from thresholds
}

/** Time of day profile */
export interface TimeOfDayProfile {
  period: 'morning' | 'afternoon' | 'evening' | 'night';
  typicalLighting: string;
  thresholdAdjustment: number;
}

/** Adaptive threshold configuration */
export interface AdaptiveThresholdConfig {
  baseThresholds: BiomarkerCQIThresholds;
  deviceMultiplier: number;
  environmentAdjustment: number;
  timeAdjustment: number;
  finalThresholds: BiomarkerCQIThresholds;
}

// Known device profiles
const DEVICE_PROFILES: Record<string, Partial<DeviceQualityProfile>> = {
  'iphone_14': {
    manufacturer: 'Apple',
    expectedVpqRange: { min: 0.65, max: 0.95 },
    expectedSnrRange: { min: 5, max: 25 },
    noiseFloor: 0.02,
    sensorQuality: 'high',
    thresholdMultiplier: 0.95  // Can use slightly lower thresholds
  },
  'iphone_13': {
    manufacturer: 'Apple',
    expectedVpqRange: { min: 0.60, max: 0.92 },
    expectedSnrRange: { min: 4, max: 22 },
    noiseFloor: 0.025,
    sensorQuality: 'high',
    thresholdMultiplier: 0.97
  },
  'samsung_s23': {
    manufacturer: 'Samsung',
    expectedVpqRange: { min: 0.55, max: 0.90 },
    expectedSnrRange: { min: 3, max: 20 },
    noiseFloor: 0.03,
    sensorQuality: 'high',
    thresholdMultiplier: 1.0
  },
  'samsung_s22': {
    manufacturer: 'Samsung',
    expectedVpqRange: { min: 0.50, max: 0.88 },
    expectedSnrRange: { min: 2, max: 18 },
    noiseFloor: 0.035,
    sensorQuality: 'medium',
    thresholdMultiplier: 1.02
  },
  'pixel_8': {
    manufacturer: 'Google',
    expectedVpqRange: { min: 0.60, max: 0.92 },
    expectedSnrRange: { min: 4, max: 22 },
    noiseFloor: 0.025,
    sensorQuality: 'high',
    thresholdMultiplier: 0.98
  },
  'pixel_7': {
    manufacturer: 'Google',
    expectedVpqRange: { min: 0.55, max: 0.88 },
    expectedSnrRange: { min: 3, max: 20 },
    noiseFloor: 0.03,
    sensorQuality: 'medium',
    thresholdMultiplier: 1.0
  },
  'default': {
    manufacturer: 'Unknown',
    expectedVpqRange: { min: 0.40, max: 0.85 },
    expectedSnrRange: { min: 0, max: 15 },
    noiseFloor: 0.05,
    sensorQuality: 'medium',
    thresholdMultiplier: 1.05  // Slightly higher for unknown devices
  }
};

// Environment profiles
const ENVIRONMENT_PROFILES: Record<string, EnvironmentProfile> = {
  'indoor': {
    type: 'indoor',
    lightingStability: 0.9,
    colorTemperature: 4000,
    thresholdAdjustment: 0  // Baseline
  },
  'outdoor': {
    type: 'outdoor',
    lightingStability: 0.6,
    colorTemperature: 5500,
    thresholdAdjustment: 0.03  // Slightly higher thresholds
  },
  'low-light': {
    type: 'low-light',
    lightingStability: 0.7,
    colorTemperature: 2700,
    thresholdAdjustment: 0.08  // Higher thresholds for challenging conditions
  },
  'bright': {
    type: 'bright',
    lightingStability: 0.85,
    colorTemperature: 6000,
    thresholdAdjustment: 0.02
  },
  'mixed': {
    type: 'mixed',
    lightingStability: 0.5,
    colorTemperature: 4500,
    thresholdAdjustment: 0.05
  }
};

// Time of day profiles
const TIME_PROFILES: Record<string, TimeOfDayProfile> = {
  'morning': {
    period: 'morning',
    typicalLighting: 'Natural daylight, variable',
    thresholdAdjustment: 0.01
  },
  'afternoon': {
    period: 'afternoon',
    typicalLighting: 'Peak daylight',
    thresholdAdjustment: 0
  },
  'evening': {
    period: 'evening',
    typicalLighting: 'Mixed artificial/natural',
    thresholdAdjustment: 0.02
  },
  'night': {
    period: 'night',
    typicalLighting: 'Artificial only',
    thresholdAdjustment: 0.03
  }
};

/**
 * Detect device profile from device string
 */
export function detectDeviceProfile(deviceString: string): DeviceQualityProfile {
  const normalized = deviceString.toLowerCase().replace(/\s+/g, '_');
  
  // Try to match known devices
  for (const [key, profile] of Object.entries(DEVICE_PROFILES)) {
    if (key !== 'default' && normalized.includes(key.replace('_', ''))) {
      return {
        deviceId: deviceString,
        model: key,
        lastUpdated: new Date().toISOString(),
        ...profile
      } as DeviceQualityProfile;
    }
  }
  
  // Check manufacturer at least
  const manufacturers = ['apple', 'samsung', 'google', 'pixel', 'iphone'];
  for (const mfr of manufacturers) {
    if (normalized.includes(mfr)) {
      // Use closest matching profile
      const matchingKey = Object.keys(DEVICE_PROFILES)
        .find(k => k.includes(mfr.substring(0, 4)));
      if (matchingKey) {
        return {
          deviceId: deviceString,
          model: 'detected_' + mfr,
          lastUpdated: new Date().toISOString(),
          ...DEVICE_PROFILES[matchingKey]
        } as DeviceQualityProfile;
      }
    }
  }
  
  return {
    deviceId: deviceString,
    model: 'unknown',
    lastUpdated: new Date().toISOString(),
    ...DEVICE_PROFILES.default
  } as DeviceQualityProfile;
}

/**
 * Get current time of day period
 */
export function getTimeOfDayPeriod(): 'morning' | 'afternoon' | 'evening' | 'night' {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

/**
 * Compute adaptive thresholds for a biomarker
 */
export function computeAdaptiveThresholds(
  biomarker: string,
  deviceString?: string,
  environmentType?: string
): AdaptiveThresholdConfig {
  // Get base thresholds
  const baseThresholds = BIOMARKER_CQI_THRESHOLDS[biomarker.toLowerCase()] ?? 
                        BIOMARKER_CQI_THRESHOLDS.default;
  
  // Get device multiplier
  const deviceProfile = deviceString ? detectDeviceProfile(deviceString) : null;
  const deviceMultiplier = deviceProfile?.thresholdMultiplier ?? 1.0;
  const deviceModel = deviceProfile?.model ?? 'unknown';
  
  // Get environment adjustment
  const envProfile = ENVIRONMENT_PROFILES[environmentType || 'indoor'] ??
                    ENVIRONMENT_PROFILES.indoor;
  const environmentAdjustment = envProfile.thresholdAdjustment;
  
  // Get time adjustment
  const timePeriod = getTimeOfDayPeriod();
  const timeProfile = TIME_PROFILES[timePeriod];
  const timeAdjustment = timeProfile.thresholdAdjustment;
  
  // Compute final thresholds
  const totalAdjustment = environmentAdjustment + timeAdjustment;
  
  const finalThresholds: BiomarkerCQIThresholds = {
    minimum: Math.min(0.95, (baseThresholds.minimum * deviceMultiplier) + totalAdjustment),
    recommended: Math.min(0.95, (baseThresholds.recommended * deviceMultiplier) + totalAdjustment),
    optimal: Math.min(1.0, (baseThresholds.optimal * deviceMultiplier) + totalAdjustment)
  };
  
  secureLog.log('📊 VitalFusion Adaptive Thresholds: Computed', {
    biomarker,
    device: deviceModel,
    environment: environmentType || 'indoor',
    timePeriod,
    baseMin: baseThresholds.minimum.toFixed(3),
    finalMin: finalThresholds.minimum.toFixed(3),
    deviceMult: deviceMultiplier.toFixed(3),
    envAdj: environmentAdjustment.toFixed(3)
  });
  
  return {
    baseThresholds,
    deviceMultiplier,
    environmentAdjustment,
    timeAdjustment,
    finalThresholds
  };
}

/**
 * Check if device VPQ is within expected range
 */
export function isVpqWithinExpectedRange(
  vpq: number,
  deviceString: string
): { inRange: boolean; expectedRange: { min: number; max: number } } {
  const profile = detectDeviceProfile(deviceString);
  const expectedRange = profile.expectedVpqRange || { min: 0.3, max: 0.9 };
  
  return {
    inRange: vpq >= expectedRange.min && vpq <= expectedRange.max,
    expectedRange
  };
}

/**
 * Detect potential sensor drift by comparing recent VPQ to historical
 */
export function detectPotentialDrift(
  recentVpqAvg: number,
  historicalVpqAvg: number,
  threshold: number = 0.10
): { driftDetected: boolean; driftMagnitude: number; recommendation: string } {
  const driftMagnitude = historicalVpqAvg - recentVpqAvg;
  const driftDetected = Math.abs(driftMagnitude) > threshold;
  
  let recommendation = '';
  if (driftDetected) {
    if (driftMagnitude > 0) {
      recommendation = 'VPQ has decreased - consider device cleaning or recalibration';
    } else {
      recommendation = 'VPQ has increased - sensor performance may have improved';
    }
  } else {
    recommendation = 'VPQ is stable within expected range';
  }
  
  return { driftDetected, driftMagnitude, recommendation };
}

/**
 * Get recommended environment for optimal scanning
 */
export function getOptimalEnvironmentRecommendation(
  currentEnv: string
): { recommendation: string; expectedImprovement: number } {
  const currentProfile = ENVIRONMENT_PROFILES[currentEnv] ?? ENVIRONMENT_PROFILES.indoor;
  const optimalProfile = ENVIRONMENT_PROFILES.indoor;
  
  const expectedImprovement = currentProfile.thresholdAdjustment - optimalProfile.thresholdAdjustment;
  
  let recommendation = '';
  if (currentEnv === 'low-light') {
    recommendation = 'Move to better lighting - expect up to 8% threshold improvement';
  } else if (currentEnv === 'outdoor') {
    recommendation = 'Indoor environment with stable lighting is optimal';
  } else if (currentEnv === 'indoor') {
    recommendation = 'Current environment is optimal for scanning';
  } else {
    recommendation = 'Seek stable, well-lit indoor environment';
  }
  
  return { recommendation, expectedImprovement };
}
