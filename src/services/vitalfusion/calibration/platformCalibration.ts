/**
 * Platform Calibration
 * Device and platform-specific calibration adjustments
 */

import { Capacitor } from '@capacitor/core';

export interface PlatformFactors {
  cameraQualityFactor: number;
  lightingSensitivity: number;
  frameRateFactor: number;
  processingCapability: 'low' | 'medium' | 'high';
}

export interface DeviceProfile {
  platform: 'ios' | 'android' | 'web';
  isNative: boolean;
  screenSize: 'small' | 'medium' | 'large';
  hasHighRefreshRate: boolean;
  estimatedPerformance: 'low' | 'medium' | 'high';
}

export function getDeviceProfile(): DeviceProfile {
  const platform = Capacitor.getPlatform() as 'ios' | 'android' | 'web';
  const isNative = Capacitor.isNativePlatform();
  
  const width = window.innerWidth;
  let screenSize: 'small' | 'medium' | 'large' = 'medium';
  if (width < 768) screenSize = 'small';
  else if (width >= 1024) screenSize = 'large';

  // Estimate performance based on platform
  let estimatedPerformance: 'low' | 'medium' | 'high' = 'medium';
  if (isNative) {
    estimatedPerformance = platform === 'ios' ? 'high' : 'medium';
  }

  return {
    platform,
    isNative,
    screenSize,
    hasHighRefreshRate: false, // Would need actual detection
    estimatedPerformance,
  };
}

export function getPlatformFactors(): PlatformFactors {
  const profile = getDeviceProfile();
  
  let cameraQualityFactor = 1.0;
  let lightingSensitivity = 1.0;
  let frameRateFactor = 1.0;
  let processingCapability: 'low' | 'medium' | 'high' = 'medium';

  switch (profile.platform) {
    case 'ios':
      cameraQualityFactor = 1.1; // iOS cameras tend to be well-calibrated
      lightingSensitivity = 0.95;
      processingCapability = 'high';
      break;
    case 'android':
      cameraQualityFactor = 1.0;
      lightingSensitivity = 1.0;
      processingCapability = profile.estimatedPerformance;
      break;
    case 'web':
      cameraQualityFactor = 0.95; // Web camera access can be variable
      lightingSensitivity = 1.05;
      processingCapability = 'medium';
      break;
  }

  // Adjust for screen size (mobile cameras are often different)
  if (profile.screenSize === 'small') {
    frameRateFactor = 0.9;
  }

  return {
    cameraQualityFactor,
    lightingSensitivity,
    frameRateFactor,
    processingCapability,
  };
}

export function applyPlatformCalibration(
  rawValue: number,
  metricType: string,
  factors: PlatformFactors
): number {
  // Apply camera quality factor for optical measurements
  if (['heart_rate', 'spo2', 'respiration_rate'].includes(metricType)) {
    return rawValue * factors.cameraQualityFactor;
  }

  // Apply lighting sensitivity for color-based measurements
  if (['hemoglobin', 'bilirubin'].includes(metricType)) {
    return rawValue * factors.lightingSensitivity;
  }

  return rawValue;
}

export function getOptimalScanSettings(): {
  targetFps: number;
  resolution: '720p' | '1080p';
  exposureLock: boolean;
  whiteBalanceLock: boolean;
} {
  const profile = getDeviceProfile();
  
  let targetFps = 30;
  let resolution: '720p' | '1080p' = '720p';
  
  if (profile.estimatedPerformance === 'high') {
    resolution = '1080p';
  }
  
  if (profile.estimatedPerformance === 'low') {
    targetFps = 24;
    resolution = '720p';
  }

  return {
    targetFps,
    resolution,
    exposureLock: profile.isNative, // Only lock on native platforms
    whiteBalanceLock: true,
  };
}

// Additional exports for baselinePlausibility compatibility
import { supabase } from '@/integrations/supabase/client';

export interface PlatformVitalStats {
  hr: { mean: number; std: number; count: number };
  systolic: { mean: number; std: number; count: number };
  diastolic: { mean: number; std: number; count: number };
  spo2: { mean: number; std: number; count: number };
  rr: { mean: number; std: number; count: number };
}

export async function loadPlatformVitalStats(): Promise<PlatformVitalStats> {
  try {
    const { data: anchors } = await supabase
      .from('acuvital_unified_anchors')
      .select('metric_type, anchor_value')
      .eq('is_active', true)
      .in('metric_type', ['heart_rate', 'blood_pressure_systolic', 'blood_pressure_diastolic', 'spo2', 'respiration_rate']);

    if (!anchors || anchors.length === 0) {
      return getDefaultPlatformStats();
    }

    const stats: Record<string, number[]> = {
      hr: [],
      systolic: [],
      diastolic: [],
      spo2: [],
      rr: [],
    };

    for (const anchor of anchors) {
      switch (anchor.metric_type) {
        case 'heart_rate':
          stats.hr.push(anchor.anchor_value);
          break;
        case 'blood_pressure_systolic':
          stats.systolic.push(anchor.anchor_value);
          break;
        case 'blood_pressure_diastolic':
          stats.diastolic.push(anchor.anchor_value);
          break;
        case 'spo2':
          stats.spo2.push(anchor.anchor_value);
          break;
        case 'respiration_rate':
          stats.rr.push(anchor.anchor_value);
          break;
      }
    }

    return {
      hr: calculateStats(stats.hr, 72),
      systolic: calculateStats(stats.systolic, 120),
      diastolic: calculateStats(stats.diastolic, 80),
      spo2: calculateStats(stats.spo2, 98),
      rr: calculateStats(stats.rr, 16),
    };
  } catch (error) {
    console.error('Failed to load platform vital stats:', error);
    return getDefaultPlatformStats();
  }
}

function calculateStats(values: number[], defaultMean: number): { mean: number; std: number; count: number } {
  if (values.length === 0) {
    return { mean: defaultMean, std: 0, count: 0 };
  }

  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  const std = Math.sqrt(variance);

  return { mean, std, count: values.length };
}

function getDefaultPlatformStats(): PlatformVitalStats {
  return {
    hr: { mean: 72, std: 10, count: 0 },
    systolic: { mean: 120, std: 12, count: 0 },
    diastolic: { mean: 80, std: 8, count: 0 },
    spo2: { mean: 98, std: 1.5, count: 0 },
    rr: { mean: 16, std: 2, count: 0 },
  };
}
