/**
 * Coefficient Reconciliation Bridge
 * 
 * Implements the calibrated → uncalibrated feedback loop:
 *   k_uncal_new = k_uncal × (Output_cal / Output_uncal)
 * 
 * Calibrated mode becomes ground truth corrector.
 * Uncalibrated mode becomes learning explorer.
 * Bounded to prevent runaway corrections.
 */

import type { ReconciliationResult } from './types';

/** Min/max bounds for the correction ratio to prevent runaway */
const RECONCILIATION_RATIO_MIN = 0.85;
const RECONCILIATION_RATIO_MAX = 1.15;

/**
 * Reconcile uncalibrated coefficients using calibrated output as ground truth.
 * 
 * @param kUncal - Current uncalibrated coefficient
 * @param outputCal - Output value from calibrated mode
 * @param outputUncal - Output value from uncalibrated mode
 * @returns ReconciliationResult with bounded correction
 */
export function reconcileCoefficients(
  kUncal: number,
  outputCal: number,
  outputUncal: number
): ReconciliationResult {
  // Guard: avoid division by zero or near-zero
  if (Math.abs(outputUncal) < 0.001 || Math.abs(outputCal) < 0.001) {
    return {
      originalK: kUncal,
      reconciledK: kUncal,
      correctionRatio: 1.0,
      bounded: false,
    };
  }

  // Raw correction ratio
  let correctionRatio = outputCal / outputUncal;

  // Bound the ratio to prevent runaway
  let bounded = false;
  if (correctionRatio < RECONCILIATION_RATIO_MIN) {
    correctionRatio = RECONCILIATION_RATIO_MIN;
    bounded = true;
  } else if (correctionRatio > RECONCILIATION_RATIO_MAX) {
    correctionRatio = RECONCILIATION_RATIO_MAX;
    bounded = true;
  }

  const reconciledK = kUncal * correctionRatio;

  return {
    originalK: kUncal,
    reconciledK,
    correctionRatio,
    bounded,
  };
}

/**
 * Batch reconcile multiple coefficient keys.
 */
export function reconcileCoefficientBatch(
  kUncalMap: Record<string, number>,
  outputCalMap: Record<string, number>,
  outputUncalMap: Record<string, number>
): Record<string, ReconciliationResult> {
  const results: Record<string, ReconciliationResult> = {};

  for (const metricName of Object.keys(kUncalMap)) {
    const kUncal = kUncalMap[metricName];
    const outputCal = outputCalMap[metricName];
    const outputUncal = outputUncalMap[metricName];

    if (kUncal !== undefined && outputCal !== undefined && outputUncal !== undefined) {
      results[metricName] = reconcileCoefficients(kUncal, outputCal, outputUncal);
    }
  }

  return results;
}
