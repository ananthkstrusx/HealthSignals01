/**
 * Lighting Correction Submodule
 * Compensates optical distortion under varied ambient conditions
 */

export interface LightingMetrics {
  lux: number;
  colorTemperature: number; // in Kelvin
  flickerIndex?: number;
  exposureMs?: number;
  gain?: number;
  brightness?: number;
}

export interface LightingQualityIndex {
  score: number; // 0-1, higher is better
  category: 'poor' | 'low' | 'moderate' | 'good' | 'very-good' | 'excellent';
  correctionFactor: number; // multiplicative weight for biomarker features
  recommendation: string;
}

/**
 * Calculate Lighting Quality Index (LQI) from ambient conditions
 * Enhanced with re-capture prompting for poor conditions
 */
export function calculateLightingQualityIndex(
  lighting: LightingMetrics,
  snr?: number
): LightingQualityIndex {
  const { lux, colorTemperature, flickerIndex = 0 } = lighting;
  
  // Optimal ranges
  const OPTIMAL_LUX_MIN = 300;
  const OPTIMAL_LUX_MAX = 800;
  const OPTIMAL_COLOR_TEMP_MIN = 4000;
  const OPTIMAL_COLOR_TEMP_MAX = 6500;
  
  // Lux score (0-1)
  let luxScore = 0;
  if (lux < OPTIMAL_LUX_MIN) {
    luxScore = lux / OPTIMAL_LUX_MIN;
  } else if (lux > OPTIMAL_LUX_MAX) {
    luxScore = Math.max(0, 1 - (lux - OPTIMAL_LUX_MAX) / 1000);
  } else {
    luxScore = 1.0;
  }
  
  // Color temperature score (0-1)
  let colorTempScore = 0;
  if (colorTemperature < OPTIMAL_COLOR_TEMP_MIN) {
    colorTempScore = colorTemperature / OPTIMAL_COLOR_TEMP_MIN;
  } else if (colorTemperature > OPTIMAL_COLOR_TEMP_MAX) {
    colorTempScore = Math.max(0, 1 - (colorTemperature - OPTIMAL_COLOR_TEMP_MAX) / 2000);
  } else {
    colorTempScore = 1.0;
  }
  
  // Flicker penalty
  const flickerScore = Math.max(0, 1 - flickerIndex * 2);
  
  // SNR bonus if available
  const snrScore = snr ? Math.min(1, snr / 30) : 0.7;
  
  // Weighted composite score
  const score = (
    luxScore * 0.4 +
    colorTempScore * 0.3 +
    flickerScore * 0.15 +
    snrScore * 0.15
  );
  
  // Determine category
  let category: LightingQualityIndex['category'];
  let recommendation: string;
  
  if (score >= 0.9) {
    category = 'excellent';
    recommendation = 'Lighting conditions are excellent for accurate biomarker estimation.';
  } else if (score >= 0.75) {
    category = 'very-good';
    recommendation = 'Lighting conditions are very good. Minimal adjustments needed.';
  } else if (score >= 0.6) {
    category = 'good';
    recommendation = 'Lighting conditions are acceptable. Minor corrections will be applied.';
  } else if (score >= 0.45) {
    category = 'moderate';
    recommendation = 'Lighting is moderate. Consider improving illumination for better accuracy.';
  } else if (score >= 0.3) {
    category = 'low';
    recommendation = 'Low lighting detected. Accuracy may be reduced. Improve lighting if possible.';
  } else {
    category = 'poor';
    recommendation = 'Poor lighting conditions. Results may be unreliable. Please re-capture with better lighting.';
  }
  
  // Calculate correction factor (inverse relationship with quality for compensation)
  const correctionFactor = 0.7 + (score * 0.5); // Range: 0.7-1.2
  
  // Log LQI feedback for monitoring
  if (score < 0.4) {
    console.warn('⚠️ LQI Below Threshold - Prompt Re-capture:', {
      score: score.toFixed(2),
      lux,
      colorTemperature,
      recommendation
    });
  }
  
  return {
    score,
    category,
    correctionFactor,
    recommendation
  };
}

/**
 * Apply illumination correction to rPPG signal amplitude
 */
export function applyIlluminationCorrection(
  signalAmplitude: number[],
  correctionFactor: number
): number[] {
  return signalAmplitude.map(val => val * correctionFactor);
}

/**
 * Estimate lighting metrics from camera metadata
 */
export function estimateLightingFromMetadata(
  exposureMs?: number,
  iso?: number,
  brightness?: number
): Partial<LightingMetrics> {
  // Rough estimation when direct lux meter unavailable
  const estimatedLux = brightness 
    ? brightness * 10 
    : (exposureMs && iso) 
      ? (1000 / exposureMs) * (iso / 100) * 50
      : 400; // default assumption
  
  return {
    lux: Math.max(0, Math.min(2000, estimatedLux)),
    colorTemperature: 5500, // assume daylight if unknown
    exposureMs,
    gain: iso ? iso / 100 : undefined
  };
}
