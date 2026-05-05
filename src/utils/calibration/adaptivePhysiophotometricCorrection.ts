/**
 * Adaptive Physiophotometric Correction (APC) Module
 * Proprietary correction formulas for VitalFusion AI biomarkers
 * Compensates for population and environmental effects on optical biomarker estimation
 */

export interface APCProfile {
  fitzpatrick: number; // 1-6
  bmi: number; // kg/m²
  age: number; // years
  lightingQualityIndex: number; // 0-1 (0=poor, 1=excellent)
  vascularPulseQuality: number; // 0-1 (0=weak, 1=strong)
}

export interface APCCoefficients {
  hba1c: {
    alpha_fitzpatrick: number;
    alpha_lighting: number;
    alpha_bmi: number;
    alpha_vpq: number;
  };
  cholesterol: {
    beta_fitzpatrick: number;
    beta_lighting: number;
    beta_bmi: number;
    beta_age: number;
  };
}

// Default APC coefficients (trainable in future versions)
// Adjusted to correct systematic overestimation in raw biomarker predictions
export const DEFAULT_APC_COEFFICIENTS: APCCoefficients = {
  hba1c: {
    alpha_fitzpatrick: 0.08,
    alpha_lighting: 0.12,
    alpha_bmi: 0.05,
    alpha_vpq: 0.10
  },
  cholesterol: {
    beta_fitzpatrick: 0.06,
    beta_lighting: 0.10,
    beta_bmi: 0.04,
    beta_age: 0.03
  }
};

// Tri-biomarker calibration coefficients (VF-CAL-TRI-2025)
// Tuned to cohort data and clinical validation targets
export const TRI_BIOMARKER_CALIBRATION = {
  glucose: {
    alpha: 1.90,      // Multiplicative scale factor
    beta: 0.0,        // Additive bias
    gamma_L: -2.0,    // Lighting quality correction
    gamma_V: 3.0,     // Vascular pulse quality correction
    bounds: [30, 600] as [number, number]
  },
  cholesterol: {
    alpha: 0.70,      // Scale factor (reduces ~30% overestimation)
    beta: 0.0,        // Additive bias
    gamma_BMI: 0.8,   // BMI correction per unit above/below 25
    gamma_F: -1.2,    // Fitzpatrick correction per unit from midpoint (3)
    bounds: [80, 600] as [number, number]
  },
  hba1c: {
    glucose_coef: 0.028,  // Glucose contribution
    baseline: 2.5,         // Baseline HbA1c
    chol_coef: 0.10,       // Cholesterol contribution
    raw_weight: 0.15,      // Weight for raw HbA1c magnitude (stabilizer)
    bounds: [3.5, 15.0] as [number, number]
  }
};

// Confidence thresholds
export const CONFIDENCE_THRESHOLDS = {
  VPQ_MIN: 0.35,    // Below this = low confidence
  LQI_MIN: 0.3      // Below this = low confidence
};

/**
 * Clamp value to physiological bounds
 */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Correct Glucose prediction using tri-biomarker calibration (VF-TB-001)
 */
export function correctGlucose(
  prediction: number,
  lightingQualityIndex: number,
  vascularPulseQuality: number
): number {
  const { alpha, beta, gamma_L, gamma_V, bounds } = TRI_BIOMARKER_CALIBRATION.glucose;
  
  // Context-aware correction
  const corrected = 
    alpha * prediction +
    beta +
    gamma_L * (lightingQualityIndex - 0.8) +
    gamma_V * (1 - vascularPulseQuality);
  
  return clamp(corrected, bounds[0], bounds[1]);
}

/**
 * Correct Cholesterol prediction using tri-biomarker calibration (VF-TB-001)
 * Overload 1: New tri-biomarker approach
 */
export function correctCholesterol(
  prediction: number,
  bmi: number,
  fitzpatrickType: number
): number;
/**
 * Overload 2: Legacy APC approach (backwards compatibility)
 */
export function correctCholesterol(
  prediction: number,
  profile: APCProfile,
  coefficients?: APCCoefficients['cholesterol']
): number;
/**
 * Implementation
 */
export function correctCholesterol(
  prediction: number,
  bmiOrProfile: number | APCProfile,
  fitzpatrickOrCoefficients?: number | APCCoefficients['cholesterol']
): number {
  // New tri-biomarker approach
  if (typeof bmiOrProfile === 'number' && typeof fitzpatrickOrCoefficients === 'number') {
    const bmi = bmiOrProfile;
    const fitzpatrickType = fitzpatrickOrCoefficients;
    const { alpha, beta, gamma_BMI, gamma_F, bounds } = TRI_BIOMARKER_CALIBRATION.cholesterol;
    
    // Context-aware correction with BMI and Fitzpatrick adjustments
    const corrected = 
      alpha * prediction +
      beta +
      gamma_BMI * (bmi - 25) +
      gamma_F * (fitzpatrickType - 3);
    
    return clamp(corrected, bounds[0], bounds[1]);
  }
  
  // Legacy APC approach (backwards compatibility)
  const profile = bmiOrProfile as APCProfile;
  const coefficients = (fitzpatrickOrCoefficients as APCCoefficients['cholesterol']) || DEFAULT_APC_COEFFICIENTS.cholesterol;
  const { fitzpatrick, bmi, age, lightingQualityIndex } = profile;
  const { beta_fitzpatrick, beta_lighting, beta_bmi, beta_age } = coefficients;

  // Legacy formula with global baseline
  const globalBaseline = 0.73;
  const F_adj_raw = globalBaseline
    - beta_fitzpatrick * ((fitzpatrick - 3) / 3)
    - beta_lighting * (lightingQualityIndex - 0.8)
    + beta_bmi * ((bmi - 25) / 25)
    + beta_age * ((age - 45) / 45);

  const F_adj = Math.max(0.4, Math.min(1.2, F_adj_raw));
  const corrected = prediction * F_adj;
  
  return Math.max(100, Math.min(400, corrected));
}

/**
 * Correct HbA1c using tri-biomarker fusion (VF-TB-001)
 * Derives HbA1c from corrected Glucose + Cholesterol + raw HbA1c magnitude
 * This approach fixes sign inversion issues in raw optical predictions
 * 
 * Overload 1: New tri-biomarker fusion approach
 */
export function correctHbA1c(
  rawHbA1cPrediction: number,
  correctedGlucose: number,
  correctedCholesterol: number
): number;
/**
 * Overload 2: Legacy APC approach (backwards compatibility)
 */
export function correctHbA1c(
  prediction: number,
  profile: APCProfile,
  coefficients?: APCCoefficients['hba1c']
): number;
/**
 * Implementation
 */
export function correctHbA1c(
  rawPredictionOrPrediction: number,
  correctedGlucoseOrProfile: number | APCProfile,
  correctedCholesterolOrCoefficients?: number | APCCoefficients['hba1c']
): number {
  // New tri-biomarker fusion approach
  if (typeof correctedGlucoseOrProfile === 'number' && typeof correctedCholesterolOrCoefficients === 'number') {
    const rawHbA1cPrediction = rawPredictionOrPrediction;
    const correctedGlucose = correctedGlucoseOrProfile;
    const correctedCholesterol = correctedCholesterolOrCoefficients;
    const { glucose_coef, baseline, chol_coef, raw_weight, bounds } = TRI_BIOMARKER_CALIBRATION.hba1c;
    
    // Tri-fusion formula:
    // HbA1c = (glucose contribution) + baseline + (cholesterol contribution) + (raw stabilizer)
    const corrected = 
      glucose_coef * correctedGlucose +
      baseline +
      chol_coef * ((correctedCholesterol / 200) - 1) +
      raw_weight * Math.abs(rawHbA1cPrediction);
    
    return clamp(corrected, bounds[0], bounds[1]);
  }
  
  // Legacy APC approach (backwards compatibility)
  const prediction = rawPredictionOrPrediction;
  const profile = correctedGlucoseOrProfile as APCProfile;
  const coefficients = (correctedCholesterolOrCoefficients as APCCoefficients['hba1c']) || DEFAULT_APC_COEFFICIENTS.hba1c;
  const { fitzpatrick, bmi, lightingQualityIndex, vascularPulseQuality } = profile;
  const { alpha_fitzpatrick, alpha_lighting, alpha_bmi, alpha_vpq } = coefficients;

  const globalBaseline = 1.0;
  const F_adj_raw = globalBaseline
    - alpha_fitzpatrick * ((fitzpatrick - 3) / 3)
    - alpha_lighting * (lightingQualityIndex - 0.8)
    + alpha_bmi * ((bmi - 25) / 25)
    + alpha_vpq * (1 - vascularPulseQuality);

  const F_adj = Math.max(0.85, Math.min(1.15, F_adj_raw));
  const corrected = prediction * F_adj;
  
  return Math.max(4.0, Math.min(14.0, corrected));
}

/**
 * Assess confidence level based on signal quality metrics (VF-TB-005)
 */
export function assessConfidence(
  vascularPulseQuality: number,
  lightingQualityIndex: number
): 'LOW' | 'OK' | 'HIGH' {
  if (vascularPulseQuality < CONFIDENCE_THRESHOLDS.VPQ_MIN || 
      lightingQualityIndex < CONFIDENCE_THRESHOLDS.LQI_MIN) {
    return 'LOW';
  }
  
  if (vascularPulseQuality > 0.7 && lightingQualityIndex > 0.7) {
    return 'HIGH';
  }
  
  return 'OK';
}

/**
 * Batch correction for multiple biomarkers
 */
export function applyAPCCorrections(
  predictions: {
    hba1c?: number;
    totalCholesterol?: number;
  },
  profile: APCProfile,
  coefficients: APCCoefficients = DEFAULT_APC_COEFFICIENTS
): {
  hba1c?: number;
  totalCholesterol?: number;
  correctionFactors: {
    hba1c?: number;
    cholesterol?: number;
  };
} {
  const result: any = {
    correctionFactors: {}
  };

  if (predictions.hba1c !== undefined) {
    const original = predictions.hba1c;
    result.hba1c = correctHbA1c(original, profile, coefficients.hba1c);
    result.correctionFactors.hba1c = result.hba1c / original;
  }

  if (predictions.totalCholesterol !== undefined) {
    const original = predictions.totalCholesterol;
    result.totalCholesterol = correctCholesterol(original, profile, coefficients.cholesterol);
    result.correctionFactors.cholesterol = result.totalCholesterol / original;
  }

  return result;
}

/**
 * Calculate Lighting Quality Index from ambient conditions
 * @param luxLevel Ambient illumination in lux
 * @param colorTemperature Color temperature in Kelvin
 * @returns LQI score 0-1
 */
export function calculateLightingQualityIndex(
  luxLevel: number,
  colorTemperature?: number
): number {
  // Optimal range: 400-800 lux, 5000-6500K
  let lqi = 0;

  // Lux component (weight: 0.7)
  if (luxLevel < 200) {
    lqi += 0.3 * (luxLevel / 200);
  } else if (luxLevel <= 800) {
    lqi += 0.7;
  } else {
    lqi += 0.7 * Math.exp(-(luxLevel - 800) / 500);
  }

  // Color temperature component (weight: 0.3)
  if (colorTemperature) {
    if (colorTemperature >= 5000 && colorTemperature <= 6500) {
      lqi += 0.3;
    } else {
      const deviation = Math.min(
        Math.abs(colorTemperature - 5000),
        Math.abs(colorTemperature - 6500)
      );
      lqi += 0.3 * Math.exp(-deviation / 1000);
    }
  } else {
    lqi += 0.15; // Neutral if unknown
  }

  return Math.max(0, Math.min(1, lqi));
}

/**
 * Calculate Vascular Pulse Quality from rPPG signal metrics
 * @param snr Signal-to-noise ratio
 * @param signalStrength Signal strength 0-100
 * @returns VPQ score 0-1
 */
export function calculateVascularPulseQuality(
  snr: number,
  signalStrength: number
): number {
  // SNR component (weight: 0.6)
  const snr_norm = Math.min(1, snr / 20); // 20+ dB is excellent

  // Signal strength component (weight: 0.4)
  const strength_norm = signalStrength / 100;

  return 0.6 * snr_norm + 0.4 * strength_norm;
}

/**
 * Generate APC validation metrics for monitoring
 */
export interface APCValidationMetrics {
  mae: number; // Mean Absolute Error
  bias: number; // Systematic bias %
  r2: number; // R² correlation with lab values
  fitzpatrickGroupBias: Record<string, number>; // Per-group bias
}

export function generateAPCReport(
  biomarker: 'hba1c' | 'cholesterol',
  predicted: number,
  corrected: number,
  labValue?: number
): {
  biomarker: string;
  predicted: number;
  corrected: number;
  correctionFactor: number;
  improvement?: number;
  labValue?: number;
} {
  const correctionFactor = corrected / predicted;
  const report: any = {
    biomarker,
    predicted,
    corrected,
    correctionFactor,
    labValue
  };

  if (labValue) {
    const errorBefore = Math.abs(predicted - labValue);
    const errorAfter = Math.abs(corrected - labValue);
    report.improvement = ((errorBefore - errorAfter) / errorBefore) * 100;
  }

  return report;
}
