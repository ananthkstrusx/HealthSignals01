/**
 * Personalization Engine
 * Applies user-specific adjustments based on context and calibration
 */

import type { ContextProfile, ExtendedContextProfile, CalibrationAnchor, ExerciseIntensity } from './types';

export interface PersonalizationFactors {
  hrAdjustment: number;
  bpAdjustment: number;
  rrAdjustment: number;
  metabolicAdjustment: number;
  confidenceModifier: number;
}

export interface PersonalizationResult {
  personalizedValue: number;
  params: { alpha: number; beta: number } | null;
  gammaApplied: number;
}

export function getDefaultContextProfile(): ExtendedContextProfile {
  const hour = new Date().getHours();
  let timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  
  if (hour >= 5 && hour < 12) timeOfDay = 'morning';
  else if (hour >= 12 && hour < 17) timeOfDay = 'afternoon';
  else if (hour >= 17 && hour < 21) timeOfDay = 'evening';
  else timeOfDay = 'night';

  return {
    timeOfDay,
    recentMeal: false,
    recentExercise: false,
    caffeineIntake: false,
    hydrationLevel: 'normal',
    stressLevel: 'moderate',
    exerciseIntensity: 'none',
  };
}

export function calculatePersonalizationFactors(
  context: ContextProfile,
  anchors: CalibrationAnchor[]
): PersonalizationFactors {
  let hrAdjustment = 1.0;
  let bpAdjustment = 1.0;
  let rrAdjustment = 1.0;
  let metabolicAdjustment = 1.0;
  let confidenceModifier = 1.0;

  // Time of day adjustments
  switch (context.timeOfDay) {
    case 'morning':
      hrAdjustment *= 0.98;
      bpAdjustment *= 1.02;
      break;
    case 'evening':
      hrAdjustment *= 1.02;
      bpAdjustment *= 0.98;
      break;
    case 'night':
      hrAdjustment *= 0.95;
      bpAdjustment *= 0.95;
      rrAdjustment *= 0.95;
      break;
  }

  // Recent meal adjustment
  if (context.recentMeal) {
    hrAdjustment *= 1.05;
    metabolicAdjustment *= 1.1;
    confidenceModifier *= 0.95;
  }

  // Recent exercise adjustment
  if (context.recentExercise) {
    hrAdjustment *= 1.15;
    bpAdjustment *= 1.08;
    rrAdjustment *= 1.1;
    confidenceModifier *= 0.9;
  }

  // Caffeine adjustment
  if (context.caffeineIntake) {
    hrAdjustment *= 1.05;
    bpAdjustment *= 1.03;
  }

  // Stress level adjustment
  if (context.stressLevel === 'high') {
    hrAdjustment *= 1.1;
    bpAdjustment *= 1.05;
    rrAdjustment *= 1.08;
  }

  // Hydration adjustment
  if (context.hydrationLevel === 'low') {
    bpAdjustment *= 0.97;
    confidenceModifier *= 0.95;
  }

  // Boost confidence if we have calibration anchors
  if (anchors.length >= 5) {
    confidenceModifier *= 1.1;
  }

  return {
    hrAdjustment,
    bpAdjustment,
    rrAdjustment,
    metabolicAdjustment,
    confidenceModifier: Math.min(confidenceModifier, 1.15),
  };
}

/**
 * Apply personalization to a raw value
 * Returns affine transformation: alpha * value + beta, with gamma context modifier
 */
export function applyPersonalization(
  userId: string,
  metricType: string,
  rawValue: number,
  baseline?: number,
  context?: ContextProfile,
  lighting?: { ambientLux: number; lightSource: string }
): PersonalizationResult {
  // Default affine parameters (identity transform)
  let alpha = 1.0;
  let beta = 0;
  let gamma = 1.0;

  // Apply context-based gamma adjustments
  if (context) {
    switch (context.timeOfDay) {
      case 'morning':
        gamma *= metricType.includes('bp') || metricType === 'systolic' || metricType === 'diastolic' ? 1.02 : 0.98;
        break;
      case 'evening':
        gamma *= metricType === 'hr' ? 1.02 : 0.98;
        break;
      case 'night':
        gamma *= 0.95;
        break;
    }

    if (context.stressLevel === 'high') {
      gamma *= metricType === 'hr' ? 1.08 : 1.03;
    }

    if (context.recentExercise) {
      gamma *= metricType === 'hr' ? 1.12 : 1.05;
    }

    if (context.caffeineIntake) {
      gamma *= metricType === 'hr' ? 1.04 : 1.02;
    }
  }

  // Apply baseline-based calibration if available
  if (baseline && baseline > 0) {
    // Simple bias correction toward baseline
    const deviation = rawValue - baseline;
    beta = -deviation * 0.1; // Reduce deviation by 10%
  }

  const personalizedValue = (alpha * rawValue + beta) * gamma;

  return {
    personalizedValue,
    params: { alpha, beta },
    gammaApplied: gamma,
  };
}

export function applyPersonalizationLegacy(
  rawValue: number,
  metricType: string,
  factors: PersonalizationFactors
): number {
  switch (metricType) {
    case 'heart_rate':
      return rawValue * factors.hrAdjustment;
    case 'blood_pressure_systolic':
    case 'blood_pressure_diastolic':
      return rawValue * factors.bpAdjustment;
    case 'respiration_rate':
      return rawValue * factors.rrAdjustment;
    case 'hemoglobin':
    case 'hba1c':
    case 'blood_glucose':
    case 'total_cholesterol':
      return rawValue * factors.metabolicAdjustment;
    default:
      return rawValue;
  }
}

export { ContextProfile, ExtendedContextProfile };
