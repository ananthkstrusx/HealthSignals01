/**
 * Camera Source Registry & Weighting
 * id: neuro.fall_risk.camera_sources
 * id: neuro.fall_risk.camera_weighting
 * 
 * Registers allowed camera sources and applies precision/longitudinal weights.
 * 
 * Roof/Wall mounted: High longitudinal weight (consistent placement)
 * Mobile/Tablet: High per-event precision (close-up, controlled framing)
 */

import type { CameraSource, CameraWeighting } from './types';
import { FALL_RISK_GOVERNOR_IDS } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CAMERA WEIGHTING TABLE
// ═══════════════════════════════════════════════════════════════════════════

export const CAMERA_WEIGHTING: Record<CameraSource, CameraWeighting> = {
  roof_mounted_camera: {
    source: 'roof_mounted_camera',
    longitudinalWeight: 'high',     // Best for long-term tracking
    perEventPrecision: 'medium',    // Top-down view has occlusion issues
  },
  wall_mounted_camera: {
    source: 'wall_mounted_camera',
    longitudinalWeight: 'high',     // Fixed position, consistent
    perEventPrecision: 'medium',    // May have angle limitations
  },
  mobile_phone_camera: {
    source: 'mobile_phone_camera',
    longitudinalWeight: 'low',      // Intermittent use, varying positions
    perEventPrecision: 'high',      // Close-up, controlled framing
  },
  tablet_camera: {
    source: 'tablet_camera',
    longitudinalWeight: 'medium',   // More stable than phone, less than fixed
    perEventPrecision: 'high',      // Good framing, larger sensor
  },
};

// ═══════════════════════════════════════════════════════════════════════════
// ALLOWED CAMERA SOURCES
// ═══════════════════════════════════════════════════════════════════════════

export const ALLOWED_CAMERA_SOURCES: CameraSource[] = [
  'roof_mounted_camera',
  'wall_mounted_camera',
  'mobile_phone_camera',
  'tablet_camera',
];

// ═══════════════════════════════════════════════════════════════════════════
// WEIGHT FACTOR CONVERSION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Convert weight level to numeric factor
 */
export function getWeightFactor(weight: 'high' | 'medium' | 'low'): number {
  switch (weight) {
    case 'high': return 1.0;
    case 'medium': return 0.7;
    case 'low': return 0.4;
  }
}

/**
 * Get longitudinal weight factor for a camera source
 */
export function getLongitudinalWeight(source: CameraSource): number {
  return getWeightFactor(CAMERA_WEIGHTING[source].longitudinalWeight);
}

/**
 * Get per-event precision factor for a camera source
 */
export function getPerEventPrecision(source: CameraSource): number {
  return getWeightFactor(CAMERA_WEIGHTING[source].perEventPrecision);
}

// ═══════════════════════════════════════════════════════════════════════════
// CAMERA SOURCE VALIDATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Validate camera source is allowed
 */
export function validateCameraSource(source: string): CameraSource {
  if (ALLOWED_CAMERA_SOURCES.includes(source as CameraSource)) {
    console.log(`[${FALL_RISK_GOVERNOR_IDS.CAMERA_SOURCES}] Camera source registered: ${source}`);
    return source as CameraSource;
  }
  
  // Default to tablet camera if invalid source
  console.warn(`[${FALL_RISK_GOVERNOR_IDS.CAMERA_SOURCES}] Invalid camera source: ${source}, defaulting to tablet_camera`);
  return 'tablet_camera';
}

/**
 * Get weighting info for logging
 */
export function getCameraWeightingInfo(source: CameraSource): string {
  const weighting = CAMERA_WEIGHTING[source];
  return `longitudinal=${weighting.longitudinalWeight}, precision=${weighting.perEventPrecision}`;
}
