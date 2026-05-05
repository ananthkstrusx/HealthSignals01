/**
 * AcuVital One - Exposure-Perfusion Decoupling (EPD)
 * 
 * Measures whether changes in perfusion signals track camera exposure
 * and lighting changes (artifact detection).
 * 
 * SAFETY:
 * - EPD improves fairness and artifact rejection
 * - Only adjusts SQI and suppresses false EBRA amplification
 * - Does not produce risk band outputs
 */

import type { TechniqueInput, EPDResult, TechniqueModifiers } from './types';
import { createFailedResult } from './types';

const VERSION = '1.0.0';

// Decoupling thresholds
const DECOUPLED_THRESHOLD = 0.7; // High decoupling = good (perfusion independent of exposure)
const COUPLED_THRESHOLD = 0.3;   // Low decoupling = bad (exposure artifacts)

// Modifier bounds
const MAX_CONFIDENCE_BOOST = 0.15;
const MAX_CONFIDENCE_PENALTY = -0.20; // Strong penalty for exposure artifacts
const EBRA_SUPPRESSION_FACTOR = 0.5;  // Reduce EBRA when artifacts detected

/**
 * Compute Exposure-Perfusion Decoupling
 * 
 * Analyzes correlation between exposure changes and OD signal changes.
 * High decoupling = real perfusion signal; Low decoupling = exposure artifacts.
 */
export async function computeEPD(input: TechniqueInput): Promise<EPDResult> {
  const startTime = performance.now();
  const inputsUsed: string[] = [];

  try {
    // Validate required inputs
    if (!input.exposureMetadata?.values?.length) {
      // Without exposure metadata, assume moderate decoupling
      return {
        name: 'EPD',
        computed: true,
        modifiers: {
          confidenceAdjustment: 0,
          ebraAmplification: 0,
          scanGateWeight: 1,
          riskBandInfluence: {},
        },
        metadata: {
          computedAt: new Date(),
          inputsUsed: [],
          version: VERSION,
          computeTimeMs: performance.now() - startTime,
        },
        internal: {
          decouplingScore: 0.6,
          artifactSuppressionFlag: false,
        },
      };
    }

    inputsUsed.push('exposureMetadata');

    if (!input.normalizedOD?.G?.length) {
      return createFailedResult('EPD', 'Missing normalized OD signals') as EPDResult;
    }
    inputsUsed.push('normalizedOD.G');

    const exposureValues = input.exposureMetadata.values;
    const odSignal = input.normalizedOD.G;

    // Ensure signals are same length
    const minLength = Math.min(exposureValues.length, odSignal.length);
    const exposure = exposureValues.slice(0, minLength);
    const od = odSignal.slice(0, minLength);

    // Compute correlation between exposure changes and OD changes
    const correlationScore = computeCorrelation(
      computeDerivative(exposure),
      computeDerivative(od)
    );

    // Decoupling is inverse of correlation (high correlation = low decoupling)
    const decouplingScore = 1 - Math.abs(correlationScore);

    // Determine if artifact suppression should be applied
    const artifactSuppressionFlag = decouplingScore < COUPLED_THRESHOLD;

    // Calculate modifiers
    const modifiers = calculateModifiers(decouplingScore, artifactSuppressionFlag);

    const computeTimeMs = performance.now() - startTime;

    return {
      name: 'EPD',
      computed: true,
      modifiers,
      metadata: {
        computedAt: new Date(),
        inputsUsed,
        version: VERSION,
        computeTimeMs,
      },
      internal: {
        decouplingScore,
        artifactSuppressionFlag,
      },
    };
  } catch (error) {
    console.error('[EPD] Computation error:', error);
    return createFailedResult('EPD', error instanceof Error ? error.message : 'Unknown error') as EPDResult;
  }
}

/**
 * Compute first derivative (change) of a signal
 */
function computeDerivative(signal: number[]): number[] {
  if (signal.length < 2) return [];
  
  const derivative: number[] = [];
  for (let i = 1; i < signal.length; i++) {
    derivative.push(signal[i] - signal[i - 1]);
  }
  return derivative;
}

/**
 * Compute Pearson correlation coefficient between two signals
 */
function computeCorrelation(signal1: number[], signal2: number[]): number {
  if (signal1.length !== signal2.length || signal1.length < 2) {
    return 0;
  }

  const n = signal1.length;
  const mean1 = signal1.reduce((a, b) => a + b, 0) / n;
  const mean2 = signal2.reduce((a, b) => a + b, 0) / n;

  let numerator = 0;
  let denom1 = 0;
  let denom2 = 0;

  for (let i = 0; i < n; i++) {
    const diff1 = signal1[i] - mean1;
    const diff2 = signal2[i] - mean2;
    numerator += diff1 * diff2;
    denom1 += diff1 * diff1;
    denom2 += diff2 * diff2;
  }

  const denominator = Math.sqrt(denom1 * denom2);
  
  if (denominator === 0) return 0;
  return numerator / denominator;
}

/**
 * Calculate modifiers based on decoupling score
 */
function calculateModifiers(decoupling: number, artifactFlag: boolean): TechniqueModifiers {
  let confidenceAdjustment = 0;
  let ebraAmplification = 0;

  if (decoupling > DECOUPLED_THRESHOLD) {
    // High decoupling = clean perfusion signal
    confidenceAdjustment = MAX_CONFIDENCE_BOOST;
    ebraAmplification = 0;
  } else if (artifactFlag) {
    // Significant exposure artifacts detected
    confidenceAdjustment = MAX_CONFIDENCE_PENALTY;
    // EPD suppresses EBRA when artifacts are present (negative amplification)
    ebraAmplification = -EBRA_SUPPRESSION_FACTOR; // Special: negative to suppress
  } else {
    // Proportional adjustment
    const t = (decoupling - COUPLED_THRESHOLD) / (DECOUPLED_THRESHOLD - COUPLED_THRESHOLD);
    confidenceAdjustment = MAX_CONFIDENCE_PENALTY + (MAX_CONFIDENCE_BOOST - MAX_CONFIDENCE_PENALTY) * t;
    ebraAmplification = 0;
  }

  return {
    confidenceAdjustment,
    ebraAmplification,
    scanGateWeight: artifactFlag ? 0.7 : 1, // Reduce scan weight when artifacts detected
    riskBandInfluence: {}, // EPD doesn't influence risk bands directly
  };
}

export default computeEPD;
