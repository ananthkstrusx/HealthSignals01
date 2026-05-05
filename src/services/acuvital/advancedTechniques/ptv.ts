/**
 * AcuVital One - Pulse Transit Variability (PTV)
 * 
 * Measures beat-to-beat variability in pulse arrival timing across ROIs.
 * Uses relative dispersion, NOT absolute Pulse Transit Time.
 * 
 * SAFETY:
 * - Does NOT compute absolute blood pressure
 * - Does NOT expose numeric timing values to UI
 * - Only produces modifiers for confidence and EBRA
 */

import type { TechniqueInput, PTVResult, TechniqueModifiers } from './types';
import { EMPTY_MODIFIERS, createFailedResult } from './types';

const VERSION = '1.0.0';

// Thresholds for variability classification
const LOW_VARIABILITY_THRESHOLD = 0.05;
const HIGH_VARIABILITY_THRESHOLD = 0.20;

// Modifier bounds
const MAX_CONFIDENCE_BOOST = 0.10;
const MAX_CONFIDENCE_PENALTY = -0.15;
const MAX_EBRA_AMPLIFICATION = 0.20;

/**
 * Compute Pulse Transit Variability
 * 
 * Measures coefficient of variation in inter-ROI pulse timing differences.
 * High variability may indicate vascular instability.
 */
export async function computePTV(input: TechniqueInput): Promise<PTVResult> {
  const startTime = performance.now();
  const inputsUsed: string[] = [];

  try {
    // Validate required inputs
    if (!input.pulseTiming) {
      return createFailedResult('PTV', 'Missing pulse timing data') as PTVResult;
    }

    const { forehead, leftCheek, rightCheek } = input.pulseTiming;
    inputsUsed.push('pulseTiming.forehead', 'pulseTiming.leftCheek', 'pulseTiming.rightCheek');

    if (!forehead?.length || !leftCheek?.length || !rightCheek?.length) {
      return createFailedResult('PTV', 'Insufficient pulse timing samples') as PTVResult;
    }

    // Compute inter-ROI timing differences
    const minLength = Math.min(forehead.length, leftCheek.length, rightCheek.length);
    const timingDiffs: number[] = [];

    for (let i = 0; i < minLength; i++) {
      // Relative timing between ROIs (not absolute PTT)
      const foreheadToLeft = Math.abs(forehead[i] - leftCheek[i]);
      const foreheadToRight = Math.abs(forehead[i] - rightCheek[i]);
      const leftToRight = Math.abs(leftCheek[i] - rightCheek[i]);
      
      // Use mean of all pairwise differences
      timingDiffs.push((foreheadToLeft + foreheadToRight + leftToRight) / 3);
    }

    // Compute coefficient of variation (relative dispersion)
    const mean = timingDiffs.reduce((a, b) => a + b, 0) / timingDiffs.length;
    const variance = timingDiffs.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / timingDiffs.length;
    const stdDev = Math.sqrt(variance);
    const variabilityIndex = mean > 0 ? stdDev / mean : 0;

    // Clamp to 0-1 range
    const clampedVariability = Math.min(1, Math.max(0, variabilityIndex));

    // Directional stability: check if variability is trending up or stable
    const firstHalf = timingDiffs.slice(0, Math.floor(timingDiffs.length / 2));
    const secondHalf = timingDiffs.slice(Math.floor(timingDiffs.length / 2));
    const firstHalfMean = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
    const secondHalfMean = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
    const directionalStabilityFlag = Math.abs(secondHalfMean - firstHalfMean) < 0.05;

    // Calculate modifiers
    const modifiers = calculateModifiers(clampedVariability, directionalStabilityFlag);

    const computeTimeMs = performance.now() - startTime;

    return {
      name: 'PTV',
      computed: true,
      modifiers,
      metadata: {
        computedAt: new Date(),
        inputsUsed,
        version: VERSION,
        computeTimeMs,
      },
      internal: {
        variabilityIndex: clampedVariability,
        directionalStabilityFlag,
      },
    };
  } catch (error) {
    console.error('[PTV] Computation error:', error);
    return createFailedResult('PTV', error instanceof Error ? error.message : 'Unknown error') as PTVResult;
  }
}

/**
 * Calculate modifiers based on variability index and stability
 */
function calculateModifiers(variabilityIndex: number, stable: boolean): TechniqueModifiers {
  let confidenceAdjustment = 0;
  let ebraAmplification = 0;

  if (variabilityIndex < LOW_VARIABILITY_THRESHOLD && stable) {
    // Low variability + stable = good signal, boost confidence
    confidenceAdjustment = MAX_CONFIDENCE_BOOST;
    ebraAmplification = 0;
  } else if (variabilityIndex > HIGH_VARIABILITY_THRESHOLD) {
    // High variability = uncertain, reduce confidence, amplify EBRA
    confidenceAdjustment = MAX_CONFIDENCE_PENALTY;
    ebraAmplification = Math.min(MAX_EBRA_AMPLIFICATION, variabilityIndex * 0.5);
  } else {
    // Medium variability = proportional adjustment
    const t = (variabilityIndex - LOW_VARIABILITY_THRESHOLD) / 
              (HIGH_VARIABILITY_THRESHOLD - LOW_VARIABILITY_THRESHOLD);
    confidenceAdjustment = MAX_CONFIDENCE_BOOST * (1 - t * 2);
    ebraAmplification = stable ? 0 : t * MAX_EBRA_AMPLIFICATION * 0.5;
  }

  return {
    confidenceAdjustment,
    ebraAmplification,
    scanGateWeight: 1, // PTV doesn't gate scans
    riskBandInfluence: {
      vitals: ebraAmplification > 0.1 ? 0.1 : 0, // Influence BP trend
    },
  };
}

export default computePTV;
