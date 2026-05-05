/**
 * Forecura Vytalynx Correction Factors
 * Tone, Lighting, BMI, and Ethnicity Corrections
 */

import { CorrectionFactors } from './types';

// Reference values for neutral conditions
const REFERENCE_LUX = 400;
const REFERENCE_COLOR_TEMP = 5000; // Kelvin

/**
 * Calculate lighting correction factor
 * ΔLighting = relative deviation from neutral reference
 */
export function calculateLightingCorrection(
  ambientLux: number,
  colorTemperature: number
): number {
  const luxDeviation = (ambientLux - REFERENCE_LUX) / REFERENCE_LUX;
  const tempDeviation = (colorTemperature - REFERENCE_COLOR_TEMP) / REFERENCE_COLOR_TEMP;
  
  // Combined lighting correction factor
  return luxDeviation * 0.6 + tempDeviation * 0.4;
}

/**
 * Calculate BMI correction factor
 * Non-linear correction for body composition effects
 */
export function calculateBMICorrection(bmi: number): number {
  // Optimal BMI range: 18.5-24.9
  const optimalBMI = 21.7; // Midpoint of healthy range
  
  if (bmi < 18.5) {
    // Underweight correction
    return -0.15 * (18.5 - bmi);
  } else if (bmi > 24.9) {
    // Overweight/obese correction
    const excess = bmi - 24.9;
    return 0.12 * Math.log1p(excess);
  }
  
  // Within healthy range - minimal correction
  return 0.02 * (bmi - optimalBMI);
}

/**
 * Calculate Fitzpatrick skin type correction
 * Index 1-6 mapped to correction weights
 */
export function calculateFitzpatrickCorrection(
  fitzpatrickType: string
): number {
  const typeMap: Record<string, number> = {
    'I': 1,
    'II': 2,
    'III': 3,
    'IV': 4,
    'V': 5,
    'VI': 6
  };
  
  const index = typeMap[fitzpatrickType] || 3; // Default to III
  
  // Correction increases with melanin content
  // Types I-II: minimal correction
  // Types III-IV: moderate correction
  // Types V-VI: higher correction for optical absorption
  return 0.08 * (index - 1);
}

/**
 * Calculate ethnicity bias correction
 * Learned embeddings from population data
 */
export function calculateEthnicityCorrection(
  ethnicity: string
): number {
  // Learned correction factors from validation data
  const ethnicityMap: Record<string, number> = {
    'caucasian': 0.0,
    'african': 0.12,
    'asian': 0.05,
    'hispanic': 0.06,
    'middle_eastern': 0.07,
    'south_asian': 0.08,
    'mixed': 0.04,
    'other': 0.03
  };
  
  return ethnicityMap[ethnicity.toLowerCase()] || 0.03;
}

/**
 * Get all correction factors for a patient
 */
export function getCorrectionFactors(
  ambientLux: number,
  colorTemperature: number,
  bmi: number,
  fitzpatrickType: string,
  ethnicity: string
): CorrectionFactors {
  return {
    deltaLighting: calculateLightingCorrection(ambientLux, colorTemperature),
    bmi: calculateBMICorrection(bmi),
    fitzpatrickIndex: calculateFitzpatrickCorrection(fitzpatrickType),
    ethnicityBias: calculateEthnicityCorrection(ethnicity)
  };
}

/**
 * Apply correction factors to raw prediction
 */
export function applyCorrectionFactors(
  rawValue: number,
  gammaCoefficients: number[],
  corrections: CorrectionFactors
): number {
  const [γ1, γ2, γ3, γ4] = gammaCoefficients;
  
  const correctionSum = 
    γ1 * corrections.deltaLighting +
    γ2 * corrections.bmi +
    γ3 * corrections.fitzpatrickIndex +
    γ4 * corrections.ethnicityBias;
  
  return rawValue + correctionSum;
}

/**
 * Validate correction magnitude (should not exceed ±30%)
 */
export function validateCorrectionMagnitude(
  rawValue: number,
  correctedValue: number
): boolean {
  const percentChange = Math.abs((correctedValue - rawValue) / rawValue);
  return percentChange <= 0.30;
}
