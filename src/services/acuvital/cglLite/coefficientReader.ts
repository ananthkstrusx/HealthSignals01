/**
 * CGL-Lite: Coefficient Reader
 * 
 * Read-only wrapper around CoefficientLoaderService.
 * Maps learned coefficients → per-metric adjustment deltas for the overlay.
 * Returns null if no trained coefficients exist (defaults = no adjustment).
 */

import { coefficientLoaderService } from '@/services/acuvital/CoefficientLoaderService';

export interface MetricAdjustmentDeltas {
  /** Per-metric delta derived from HR correction factors */
  hrDelta: number;
  /** Per-metric delta derived from BP PTT coefficients deviation from baseline */
  bpSystolicDelta: number;
  bpDiastolicDelta: number;
  /** Demographic-driven delta for a specific ethnicity */
  ethnicityHrOffset: number;
  ethnicityBpOffset: number;
  /** BMI-driven metabolic factor deviation from 1.0 */
  bmiMetabolicDelta: number;
  /** Overall coefficient version */
  coeffVersion: string;
}

/**
 * Read learned coefficient deltas for CGL overlay.
 * Returns null if only default coefficients are loaded (no trained data).
 */
export function readCoefficientDeltas(
  fitzpatrickType?: string,
  ageGroup?: 'young' | 'middle' | 'senior',
  gender?: 'male' | 'female',
  ethnicity?: string,
  bmiCategory?: 'underweight' | 'normal' | 'overweight' | 'obese'
): MetricAdjustmentDeltas | null {
  // If no trained coefficients, return null → overlay skips coefficient adjustments
  if (!coefficientLoaderService.hasTrainedCoefficients()) {
    return null;
  }

  const hrFactor = coefficientLoaderService.getHRCorrectionFactor(fitzpatrickType, ageGroup, gender);
  // Delta = factor - 1.0 (e.g., factor 1.03 → delta 0.03)
  const hrDelta = hrFactor - 1.0;

  const bpCoeffs = coefficientLoaderService.getBPCoefficients();
  // Deltas relative to neutral base (95/60 are the current defaults)
  // These represent how much the trained model shifts from default
  const bpSystolicDelta = (bpCoeffs.systolic_base - 95) / 95;
  const bpDiastolicDelta = (bpCoeffs.diastolic_base - 60) / 60;

  const ethnicityAdj = ethnicity
    ? coefficientLoaderService.getEthnicityAdjustment(ethnicity)
    : { hr_offset: 0, bp_offset: 0 };

  const bmiAdj = bmiCategory
    ? coefficientLoaderService.getBMIAdjustment(bmiCategory)
    : { bp_offset: 0, metabolic_factor: 1.0 };

  return {
    hrDelta,
    bpSystolicDelta,
    bpDiastolicDelta,
    ethnicityHrOffset: ethnicityAdj.hr_offset,
    ethnicityBpOffset: ethnicityAdj.bp_offset,
    bmiMetabolicDelta: bmiAdj.metabolic_factor - 1.0,
    coeffVersion: coefficientLoaderService.getCoefficientVersion(),
  };
}
