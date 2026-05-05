/**
 * VitalFusion CQI Engine - Composite Quality Index
 * CQI = f(VPQ, LQI, SNR) - Unified quality metric per scan
 * 
 * Governs all downstream inference eligibility
 */

import { secureLog } from '@/utils/secureLogger';

/** CQI Component Weights - device-specific overrides supported */
export interface CQIWeights {
  vpq: number;    // Video-Photoplethysmography Quality weight
  lqi: number;    // Lighting Quality Index weight
  snr: number;    // Signal-to-Noise Ratio weight
}

/** Default weights based on empirical validation */
export const DEFAULT_CQI_WEIGHTS: CQIWeights = {
  vpq: 0.40,   // Primary signal quality
  lqi: 0.30,   // Lighting conditions
  snr: 0.30    // Signal strength
};

/** Device-specific weight overrides */
export const DEVICE_CQI_WEIGHTS: Record<string, CQIWeights> = {
  'iPhone': { vpq: 0.35, lqi: 0.30, snr: 0.35 },  // Better sensors
  'Samsung': { vpq: 0.40, lqi: 0.30, snr: 0.30 },
  'Pixel': { vpq: 0.35, lqi: 0.35, snr: 0.30 },
  'default': DEFAULT_CQI_WEIGHTS
};

/** CQI input components */
export interface CQIComponents {
  vpq: number;           // 0-1 normalized
  lqi: number;           // 0-1 normalized
  snr: number;           // Raw SNR in dB (-20 to +40 typical)
  rgbBalance?: {         // Optional RGB channel balance
    r: number;
    g: number;
    b: number;
  };
  deviceModel?: string;
  environmentType?: 'indoor' | 'outdoor' | 'low-light' | 'bright';
}

/** CQI output with full breakdown */
export interface CQIResult {
  cqi: number;              // Final composite score 0-1
  components: {
    vpq: number;
    lqi: number;
    snrNormalized: number;
    rgbBalanceScore?: number;
  };
  weights: CQIWeights;
  qualityBand: 'excellent' | 'good' | 'acceptable' | 'poor' | 'rejected';
  deviceProfile: string;
  environmentFactor: number;
  timestamp: string;
}

/**
 * Normalize SNR from dB scale to 0-1
 * Typical range: -10 dB (poor) to +20 dB (excellent)
 */
export function normalizeSNR(snrDb: number): number {
  const SNR_MIN = -10;
  const SNR_MAX = 20;
  const normalized = (snrDb - SNR_MIN) / (SNR_MAX - SNR_MIN);
  return Math.max(0, Math.min(1, normalized));
}

/**
 * Compute RGB balance score
 * Ideal balance for rPPG: green-dominant with stable R/B
 */
export function computeRGBBalanceScore(rgb: { r: number; g: number; b: number }): number {
  const total = rgb.r + rgb.g + rgb.b;
  if (total === 0) return 0;

  const rRatio = rgb.r / total;
  const gRatio = rgb.g / total;
  const bRatio = rgb.b / total;

  // Ideal: G > R > B with G around 0.4-0.5
  const gScore = gRatio >= 0.35 && gRatio <= 0.55 ? 1.0 : 
                 Math.max(0, 1 - Math.abs(gRatio - 0.45) * 3);
  
  // R and B should be balanced
  const rbBalance = 1 - Math.abs(rRatio - bRatio) * 2;
  
  return (gScore * 0.6 + rbBalance * 0.4);
}

/**
 * Get environment adjustment factor
 */
export function getEnvironmentFactor(envType?: string): number {
  switch (envType) {
    case 'indoor': return 1.0;      // Baseline
    case 'outdoor': return 0.95;    // Slight penalty for variable lighting
    case 'bright': return 0.98;     // Minor adjustment
    case 'low-light': return 0.85;  // Significant penalty
    default: return 1.0;
  }
}

/**
 * Get device-specific weights
 */
export function getDeviceWeights(deviceModel?: string): CQIWeights {
  if (!deviceModel) return DEFAULT_CQI_WEIGHTS;
  
  // Match device manufacturer
  for (const [key, weights] of Object.entries(DEVICE_CQI_WEIGHTS)) {
    if (deviceModel.toLowerCase().includes(key.toLowerCase())) {
      return weights;
    }
  }
  
  return DEFAULT_CQI_WEIGHTS;
}

/**
 * Compute Composite Quality Index
 * CQI = w_vpq × VPQ + w_lqi × LQI + w_snr × normalize(SNR) [× env_factor]
 */
export function computeCQI(components: CQIComponents): CQIResult {
  const weights = getDeviceWeights(components.deviceModel);
  const envFactor = getEnvironmentFactor(components.environmentType);
  
  // Normalize SNR
  const snrNormalized = normalizeSNR(components.snr);
  
  // Optional RGB balance adjustment to LQI
  let adjustedLqi = components.lqi;
  let rgbBalanceScore: number | undefined;
  
  if (components.rgbBalance) {
    rgbBalanceScore = computeRGBBalanceScore(components.rgbBalance);
    // Blend RGB balance into LQI (20% weight)
    adjustedLqi = components.lqi * 0.8 + rgbBalanceScore * 0.2;
  }
  
  // Compute weighted CQI
  const rawCqi = 
    weights.vpq * components.vpq +
    weights.lqi * adjustedLqi +
    weights.snr * snrNormalized;
  
  // Apply environment factor
  const cqi = rawCqi * envFactor;
  
  // Determine quality band
  const qualityBand = getQualityBand(cqi);
  
  const result: CQIResult = {
    cqi: Math.max(0, Math.min(1, cqi)),
    components: {
      vpq: components.vpq,
      lqi: adjustedLqi,
      snrNormalized,
      rgbBalanceScore
    },
    weights,
    qualityBand,
    deviceProfile: components.deviceModel || 'unknown',
    environmentFactor: envFactor,
    timestamp: new Date().toISOString()
  };
  
  secureLog.log('📊 VitalFusion CQI: Computed', {
    cqi: result.cqi.toFixed(3),
    band: qualityBand,
    vpq: components.vpq.toFixed(3),
    lqi: components.lqi.toFixed(3),
    snr: components.snr.toFixed(1) + 'dB',
    device: components.deviceModel || 'unknown'
  });
  
  return result;
}

/**
 * Determine quality band from CQI score
 */
export function getQualityBand(cqi: number): 'excellent' | 'good' | 'acceptable' | 'poor' | 'rejected' {
  if (cqi >= 0.85) return 'excellent';
  if (cqi >= 0.70) return 'good';
  if (cqi >= 0.50) return 'acceptable';
  if (cqi >= 0.35) return 'poor';
  return 'rejected';
}

/**
 * Check if CQI meets minimum threshold
 */
export function meetsMinimumCQI(cqi: number, threshold: number = 0.35): boolean {
  return cqi >= threshold;
}

/**
 * Get CQI recommendation message
 */
export function getCQIRecommendation(result: CQIResult): string {
  const { cqi, components, qualityBand } = result;
  
  if (qualityBand === 'excellent' || qualityBand === 'good') {
    return 'Signal quality is good for accurate measurement.';
  }
  
  // Find weakest component
  const weakest = Math.min(components.vpq, components.lqi, components.snrNormalized);
  
  if (weakest === components.lqi) {
    return 'Improve lighting conditions for better accuracy.';
  }
  if (weakest === components.vpq) {
    return 'Keep face steady and ensure good camera focus.';
  }
  if (weakest === components.snrNormalized) {
    return 'Signal is weak - try reducing movement and improving lighting.';
  }
  
  return 'Signal quality is low - try improving scan conditions.';
}

/**
 * Store CQI metrics with device and environment tags
 */
export function createCQILogEntry(
  userId: string,
  scanId: string,
  result: CQIResult,
  additionalTags?: Record<string, string>
): Record<string, unknown> {
  return {
    userId,
    scanId,
    cqi: result.cqi,
    qualityBand: result.qualityBand,
    vpq: result.components.vpq,
    lqi: result.components.lqi,
    snrNormalized: result.components.snrNormalized,
    rgbBalanceScore: result.components.rgbBalanceScore,
    deviceProfile: result.deviceProfile,
    environmentFactor: result.environmentFactor,
    weightsUsed: result.weights,
    timestamp: result.timestamp,
    ...additionalTags
  };
}
