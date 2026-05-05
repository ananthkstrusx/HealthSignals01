/**
 * AcuVital One - Optical Normalization Module
 * 
 * RFC-001 Compliant:
 * - Device sensor response correction
 * - Ambient lighting compensation
 * - Fitzpatrick-aware reflectance normalization
 * 
 * Normalization MUST occur before SQI
 * 
 * FULLY INDEPENDENT FROM VITALFUSION
 */

export type FitzpatrickType = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';

export interface DeviceCalibration {
  sensorGamma: number;        // Sensor response curve (typically 1.0-2.2)
  whiteBalance: { R: number; G: number; B: number }; // White balance coefficients
  exposureNormalization: number; // Exposure compensation factor
  deviceId?: string;          // Device identifier for lookup
}

export interface LightingCondition {
  ambientLux: number;         // Ambient light level (0-65535)
  colorTemperature: number;   // Color temp in Kelvin (2700-6500 typical)
  stabilityScore: number;     // 0-1, how stable is the lighting
}

export interface NormalizedOD {
  R: number;
  G: number;
  B: number;
  Y: number;
  normalizationApplied: boolean;
  normalizationFactors: {
    device: number;
    lighting: number;
    skinTone: number;
  };
}

export interface NormalizedSignals {
  R: number[];
  G: number[];
  B: number[];
  Y: number[];
  meanOD: NormalizedOD;
  normalizationQuality: number; // 0-1, confidence in normalization
}

// Fitzpatrick skin tone correction factors (proprietary calibration)
// These compensate for melanin absorption differences
const FITZPATRICK_CORRECTIONS: Record<FitzpatrickType, { R: number; G: number; B: number }> = {
  'I':   { R: 1.00, G: 1.00, B: 1.00 }, // Very fair - baseline
  'II':  { R: 0.98, G: 0.99, B: 0.99 }, // Fair
  'III': { R: 0.95, G: 0.97, B: 0.98 }, // Medium
  'IV':  { R: 0.90, G: 0.94, B: 0.96 }, // Olive
  'V':   { R: 0.82, G: 0.88, B: 0.92 }, // Brown
  'VI':  { R: 0.72, G: 0.80, B: 0.88 }, // Dark - highest correction
};

// Default device calibration for unknown devices
const DEFAULT_DEVICE_CALIBRATION: DeviceCalibration = {
  sensorGamma: 2.2,
  whiteBalance: { R: 1.0, G: 1.0, B: 1.0 },
  exposureNormalization: 1.0,
};

/**
 * Apply inverse gamma correction
 * Converts from sRGB display space to linear light space
 */
function applyInverseGamma(value: number, gamma: number): number {
  // Clamp to valid range
  const clamped = Math.max(0, Math.min(1, value));
  return Math.pow(clamped, gamma);
}

/**
 * Calculate ambient lighting compensation factor
 * 
 * Proprietary AcuVital algorithm:
 * - Low light: boost signal (but increases noise)
 * - High light: attenuate (may saturate)
 * - Optimal range: 500-2000 lux
 */
function calculateLightingCompensation(ambientLux: number): number {
  const optimalLux = 1000;
  const minLux = 100;
  const maxLux = 10000;
  
  if (ambientLux < minLux) {
    // Very low light - significant boost needed
    return 1.5;
  } else if (ambientLux > maxLux) {
    // Very bright - attenuation needed
    return 0.7;
  } else if (ambientLux < optimalLux) {
    // Below optimal - linear boost
    return 1.0 + 0.5 * (1 - ambientLux / optimalLux);
  } else {
    // Above optimal - linear attenuation
    return 1.0 - 0.3 * ((ambientLux - optimalLux) / (maxLux - optimalLux));
  }
}

/**
 * Normalize a single OD value
 * 
 * Pipeline: Device correction → Lighting compensation → Skin tone adjustment
 */
export function normalizeOpticalDensity(
  rawOD: { R: number; G: number; B: number; Y: number },
  deviceCalibration: DeviceCalibration = DEFAULT_DEVICE_CALIBRATION,
  lighting: LightingCondition = { ambientLux: 1000, colorTemperature: 5500, stabilityScore: 0.8 },
  fitzpatrickType: FitzpatrickType = 'III'
): NormalizedOD {
  const { sensorGamma, whiteBalance, exposureNormalization } = deviceCalibration;
  const skinCorrection = FITZPATRICK_CORRECTIONS[fitzpatrickType];
  const lightingFactor = calculateLightingCompensation(lighting.ambientLux);
  
  // Step 1: Device-specific correction
  const deviceCorrected = {
    R: applyInverseGamma(rawOD.R, sensorGamma) * whiteBalance.R * exposureNormalization,
    G: applyInverseGamma(rawOD.G, sensorGamma) * whiteBalance.G * exposureNormalization,
    B: applyInverseGamma(rawOD.B, sensorGamma) * whiteBalance.B * exposureNormalization,
    Y: applyInverseGamma(rawOD.Y, sensorGamma) * exposureNormalization,
  };
  
  // Step 2: Lighting compensation
  const lightingCorrected = {
    R: deviceCorrected.R * lightingFactor,
    G: deviceCorrected.G * lightingFactor,
    B: deviceCorrected.B * lightingFactor,
    Y: deviceCorrected.Y * lightingFactor,
  };
  
  // Step 3: Skin tone normalization (Fitzpatrick-aware)
  const normalized = {
    R: lightingCorrected.R / skinCorrection.R,
    G: lightingCorrected.G / skinCorrection.G,
    B: lightingCorrected.B / skinCorrection.B,
    Y: lightingCorrected.Y, // Y channel not skin-tone adjusted
  };
  
  // Clamp to valid range [0, 1]
  return {
    R: Math.max(0, Math.min(1, normalized.R)),
    G: Math.max(0, Math.min(1, normalized.G)),
    B: Math.max(0, Math.min(1, normalized.B)),
    Y: Math.max(0, Math.min(1, normalized.Y)),
    normalizationApplied: true,
    normalizationFactors: {
      device: exposureNormalization,
      lighting: lightingFactor,
      skinTone: (skinCorrection.R + skinCorrection.G + skinCorrection.B) / 3,
    },
  };
}

/**
 * Normalize entire signal array
 * 
 * Applies consistent normalization across all samples
 */
export function normalizeSignalArray(
  signals: { R: number[]; G: number[]; B: number[]; Y: number[] },
  deviceCalibration: DeviceCalibration = DEFAULT_DEVICE_CALIBRATION,
  lighting: LightingCondition = { ambientLux: 1000, colorTemperature: 5500, stabilityScore: 0.8 },
  fitzpatrickType: FitzpatrickType = 'III'
): NormalizedSignals {
  const length = signals.R.length;
  
  if (length === 0) {
    return {
      R: [],
      G: [],
      B: [],
      Y: [],
      meanOD: {
        R: 0, G: 0, B: 0, Y: 0,
        normalizationApplied: false,
        normalizationFactors: { device: 1, lighting: 1, skinTone: 1 },
      },
      normalizationQuality: 0,
    };
  }
  
  // Normalize each sample
  const normalizedR: number[] = [];
  const normalizedG: number[] = [];
  const normalizedB: number[] = [];
  const normalizedY: number[] = [];
  
  for (let i = 0; i < length; i++) {
    const normalized = normalizeOpticalDensity(
      { R: signals.R[i], G: signals.G[i], B: signals.B[i], Y: signals.Y[i] },
      deviceCalibration,
      lighting,
      fitzpatrickType
    );
    normalizedR.push(normalized.R);
    normalizedG.push(normalized.G);
    normalizedB.push(normalized.B);
    normalizedY.push(normalized.Y);
  }
  
  // Calculate mean OD
  const meanR = normalizedR.reduce((a, b) => a + b, 0) / length;
  const meanG = normalizedG.reduce((a, b) => a + b, 0) / length;
  const meanB = normalizedB.reduce((a, b) => a + b, 0) / length;
  const meanY = normalizedY.reduce((a, b) => a + b, 0) / length;
  
  // Calculate normalization quality based on lighting stability
  const normalizationQuality = lighting.stabilityScore * 
    (lighting.ambientLux >= 500 && lighting.ambientLux <= 3000 ? 1.0 : 0.7);
  
  return {
    R: normalizedR,
    G: normalizedG,
    B: normalizedB,
    Y: normalizedY,
    meanOD: normalizeOpticalDensity(
      { R: meanR, G: meanG, B: meanB, Y: meanY },
      deviceCalibration,
      lighting,
      fitzpatrickType
    ),
    normalizationQuality: Math.min(1, normalizationQuality),
  };
}

/**
 * Detect device from user agent (simplified)
 */
export function detectDeviceCalibration(userAgent?: string): DeviceCalibration {
  // In production, this would use device fingerprinting
  // For now, return default calibration
  return DEFAULT_DEVICE_CALIBRATION;
}

/**
 * Estimate lighting conditions from signal variance
 * 
 * Proprietary heuristic when direct lux measurement unavailable
 */
export function estimateLightingFromSignals(
  signals: { R: number[]; G: number[]; B: number[] }
): LightingCondition {
  if (signals.R.length === 0) {
    return { ambientLux: 1000, colorTemperature: 5500, stabilityScore: 0.5 };
  }
  
  // Estimate from mean intensity
  const meanIntensity = (
    signals.R.reduce((a, b) => a + b, 0) +
    signals.G.reduce((a, b) => a + b, 0) +
    signals.B.reduce((a, b) => a + b, 0)
  ) / (3 * signals.R.length);
  
  // Map intensity to approximate lux
  const estimatedLux = 100 + meanIntensity * 5000;
  
  // Estimate color temperature from R/B ratio
  const meanR = signals.R.reduce((a, b) => a + b, 0) / signals.R.length;
  const meanB = signals.B.reduce((a, b) => a + b, 0) / signals.B.length;
  const rbRatio = meanB > 0 ? meanR / meanB : 1;
  
  // Higher R/B = warmer (lower K), lower R/B = cooler (higher K)
  const colorTemp = rbRatio > 1.2 ? 3000 : rbRatio < 0.8 ? 6500 : 5000;
  
  // Estimate stability from variance
  const variance = calculateVariance(signals.R);
  const stabilityScore = Math.max(0, 1 - variance * 2);
  
  return {
    ambientLux: Math.min(10000, Math.max(100, estimatedLux)),
    colorTemperature: colorTemp,
    stabilityScore,
  };
}

function calculateVariance(arr: number[]): number {
  if (arr.length < 2) return 0;
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  return arr.reduce((acc, val) => acc + (val - mean) ** 2, 0) / arr.length;
}
