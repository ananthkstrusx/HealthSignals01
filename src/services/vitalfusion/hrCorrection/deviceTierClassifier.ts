/**
 * Device Tier Classifier
 * id: spectrasense.hr.device_tier_tuning
 * 
 * Classifies device capability and provides tier-specific thresholds
 * for peak detection, morphology analysis, and HRV validation.
 * 
 * Section C: Device-Tier–Aware Threshold Tuning
 */

export type DeviceTier = 'HIGH_END' | 'MID_RANGE' | 'LOW_END';

export interface DeviceTierConfig {
  tier: DeviceTier;
  // C1: Peak Detection Thresholds
  peakProminenceFactor: number;      // Relative to baseline prominence
  minPeakDistanceMs: number;         // Minimum distance between peaks
  // C2: Morphology Sensitivity
  pulseShapeAsymmetryMin: number;    // Minimum asymmetry score
  // C3: HRV Beat Count Requirement
  minValidBeatsHRV: number;          // Minimum valid beats for HRV
}

/**
 * Device tier thresholds from specification (Section C)
 * 
 * C1: Peak Detection Thresholds by Device Tier
 * C2: Morphology Sensitivity by Device Tier  
 * C3: HRV Beat Count Requirement by Device Tier
 */
export const DEVICE_TIER_THRESHOLDS: Record<DeviceTier, DeviceTierConfig> = {
  HIGH_END: {
    tier: 'HIGH_END',
    // C1: peak_prominence_factor: -30%
    peakProminenceFactor: 0.70,
    minPeakDistanceMs: 240,
    // C2: pulse_shape_asymmetry_min: 0.20
    pulseShapeAsymmetryMin: 0.20,
    // C3: min_valid_beats: 40
    minValidBeatsHRV: 40
  },
  MID_RANGE: {
    tier: 'MID_RANGE',
    // C1: peak_prominence_factor: -35%
    peakProminenceFactor: 0.65,
    minPeakDistanceMs: 260,
    // C2: pulse_shape_asymmetry_min: 0.18
    pulseShapeAsymmetryMin: 0.18,
    // C3: min_valid_beats: 30
    minValidBeatsHRV: 30
  },
  LOW_END: {
    tier: 'LOW_END',
    // C1: peak_prominence_factor: -45%
    peakProminenceFactor: 0.55,
    minPeakDistanceMs: 300,
    // C2: pulse_shape_asymmetry_min: 0.15
    pulseShapeAsymmetryMin: 0.15,
    // C3: min_valid_beats: 45 (higher for low-end to ensure quality)
    minValidBeatsHRV: 45
  }
};

// Device classification thresholds
const FPS_HIGH_END_MIN = 60;
const FPS_MID_RANGE_MIN = 30;
const RESOLUTION_HIGH_END_MIN = 1080;
const RESOLUTION_MID_RANGE_MIN = 720;

// Cached current device tier
let cachedDeviceTier: DeviceTier = 'MID_RANGE';
let cachedDeviceFps: number = 30;
let cachedDeviceResolution: { width: number; height: number } = { width: 1280, height: 720 };

/**
 * Classify device tier based on camera FPS and resolution
 * 
 * Device Tier Definitions:
 * - HIGH_END: camera_fps >= 60, resolution >= 1080p
 * - MID_RANGE: camera_fps 30-59, resolution 720p-1080p
 * - LOW_END: camera_fps < 30, resolution < 720p
 */
export function classifyDeviceTier(
  fps: number,
  resolution?: { width: number; height: number }
): DeviceTier {
  const height = resolution?.height || 0;
  
  // HIGH_END: >= 60 fps AND >= 1080p
  if (fps >= FPS_HIGH_END_MIN && height >= RESOLUTION_HIGH_END_MIN) {
    return 'HIGH_END';
  }
  
  // MID_RANGE: >= 30 fps AND >= 720p
  if (fps >= FPS_MID_RANGE_MIN && height >= RESOLUTION_MID_RANGE_MIN) {
    return 'MID_RANGE';
  }
  
  // LOW_END: < 30 fps OR < 720p
  return 'LOW_END';
}

/**
 * Get device tier configuration with tuned thresholds
 */
export function getDeviceTierConfig(tier: DeviceTier): DeviceTierConfig {
  return DEVICE_TIER_THRESHOLDS[tier];
}

/**
 * Get current device tier context (cached)
 */
export function getCurrentDeviceTierContext(): {
  tier: DeviceTier;
  config: DeviceTierConfig;
  fps: number;
  resolution: { width: number; height: number };
} {
  return {
    tier: cachedDeviceTier,
    config: getDeviceTierConfig(cachedDeviceTier),
    fps: cachedDeviceFps,
    resolution: cachedDeviceResolution
  };
}

/**
 * Update cached device tier from current camera capabilities
 */
export function updateDeviceTierFromCamera(
  fps: number,
  resolution?: { width: number; height: number }
): DeviceTier {
  cachedDeviceFps = fps;
  if (resolution) {
    cachedDeviceResolution = resolution;
  }
  
  cachedDeviceTier = classifyDeviceTier(fps, resolution);
  
  console.log(`📱 [DEVICE_TIER] Classified as ${cachedDeviceTier}:`, {
    fps,
    resolution: resolution ? `${resolution.width}x${resolution.height}` : 'unknown',
    config: DEVICE_TIER_THRESHOLDS[cachedDeviceTier]
  });
  
  return cachedDeviceTier;
}

/**
 * Reset device tier to default (for testing)
 */
export function resetDeviceTier(): void {
  cachedDeviceTier = 'MID_RANGE';
  cachedDeviceFps = 30;
  cachedDeviceResolution = { width: 1280, height: 720 };
}

/**
 * Log reason constants for device tier tuning
 */
export const DEVICE_TIER_LOG_REASONS = {
  HR_PEAK_TUNED_BY_DEVICE: 'hr_peak_tuned_by_device',
  HR_MORPHOLOGY_TUNED_BY_DEVICE: 'hr_morphology_tuned_by_device',
  HRV_MIN_BEATS_BY_DEVICE: 'hrv_min_beats_by_device'
} as const;
