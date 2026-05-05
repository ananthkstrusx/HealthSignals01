/**
 * AcuVital One - Intra-Scan Stability Index (ISSI)
 * 
 * Measures physiological steadiness within a single scan,
 * independent of signal quality.
 * 
 * SAFETY:
 * - ISSI is distinct from SQI
 * - ISSI is the ONLY technique that can gate scan acceptance
 * - Weights EBRA persistence logic
 */

import type { TechniqueInput, ISSIResult, TechniqueModifiers } from './types';
import { createFailedResult } from './types';

const VERSION = '1.0.0';

// Stability classification thresholds (coefficient of variation)
const STABLE_CV_THRESHOLD = 0.15;
const VARIABLE_CV_THRESHOLD = 0.30;

// Window size for stability analysis (5 seconds at 30fps)
const WINDOW_SIZE_SAMPLES = 150;

// Modifier bounds
const MAX_CONFIDENCE_BOOST = 0.10;
const MAX_CONFIDENCE_PENALTY = -0.15;
const MAX_EBRA_PERSISTENCE_WEIGHT = 0.20;

/**
 * Compute Intra-Scan Stability Index
 * 
 * Analyzes physiological variance across time windows within a scan.
 */
export async function computeISSI(input: TechniqueInput): Promise<ISSIResult> {
  const startTime = performance.now();
  const inputsUsed: string[] = [];

  try {
    // Collect variance metrics from multiple sources
    const variances: { source: string; cv: number }[] = [];

    // rPPG variance (from normalized OD green channel)
    if (input.normalizedOD?.G?.length > 0) {
      const rppgCV = computeWindowedCV(input.normalizedOD.G, WINDOW_SIZE_SAMPLES);
      variances.push({ source: 'rppg', cv: rppgCV });
      inputsUsed.push('normalizedOD.G');
    }

    // Respiratory variance
    if (input.respiratorySignal?.length) {
      const respCV = computeWindowedCV(input.respiratorySignal, WINDOW_SIZE_SAMPLES);
      variances.push({ source: 'respiratory', cv: respCV });
      inputsUsed.push('respiratorySignal');
    }

    // Motion variance
    if (input.motionVariance?.length) {
      // Motion variance is already a variance measure, normalize it
      const motionMean = input.motionVariance.reduce((a, b) => a + b, 0) / input.motionVariance.length;
      const motionCV = Math.sqrt(motionMean) / (motionMean + 0.001); // Normalize
      variances.push({ source: 'motion', cv: Math.min(1, motionCV) });
      inputsUsed.push('motionVariance');
    }

    if (variances.length === 0) {
      return createFailedResult('ISSI', 'No variance sources available') as ISSIResult;
    }

    // Aggregate CV with weights
    // Motion has highest weight (most indicative of instability)
    const weights: Record<string, number> = { rppg: 0.4, respiratory: 0.3, motion: 0.3 };
    let weightedCV = 0;
    let totalWeight = 0;

    variances.forEach(v => {
      const w = weights[v.source] || 0.33;
      weightedCV += v.cv * w;
      totalWeight += w;
    });

    const aggregatedCV = totalWeight > 0 ? weightedCV / totalWeight : 0;

    // Compute stability score (inverse of CV, normalized 0-1)
    const stabilityScore = Math.max(0, 1 - aggregatedCV);

    // Classify stability
    let stabilityClass: 'Stable' | 'Variable' | 'Unstable';
    if (aggregatedCV < STABLE_CV_THRESHOLD) {
      stabilityClass = 'Stable';
    } else if (aggregatedCV < VARIABLE_CV_THRESHOLD) {
      stabilityClass = 'Variable';
    } else {
      stabilityClass = 'Unstable';
    }

    // ISSI is the ONLY technique that gates scans
    const scanAcceptanceGate = stabilityClass !== 'Unstable';

    // Calculate modifiers
    const modifiers = calculateModifiers(stabilityScore, stabilityClass, scanAcceptanceGate);

    const computeTimeMs = performance.now() - startTime;

    return {
      name: 'ISSI',
      computed: true,
      modifiers,
      metadata: {
        computedAt: new Date(),
        inputsUsed,
        version: VERSION,
        computeTimeMs,
      },
      internal: {
        stabilityScore,
        stabilityClass,
        scanAcceptanceGate,
      },
    };
  } catch (error) {
    console.error('[ISSI] Computation error:', error);
    return createFailedResult('ISSI', error instanceof Error ? error.message : 'Unknown error') as ISSIResult;
  }
}

/**
 * Compute coefficient of variation across sliding windows
 */
function computeWindowedCV(signal: number[], windowSize: number): number {
  if (signal.length < windowSize) {
    // For short signals, compute single CV
    return computeCV(signal);
  }

  // Compute CV for each window
  const cvs: number[] = [];
  const step = Math.floor(windowSize / 2); // 50% overlap

  for (let i = 0; i <= signal.length - windowSize; i += step) {
    const window = signal.slice(i, i + windowSize);
    cvs.push(computeCV(window));
  }

  // Return the CV of CVs (variability of variability = instability)
  return computeCV(cvs);
}

/**
 * Compute coefficient of variation for a signal
 */
function computeCV(signal: number[]): number {
  if (signal.length < 2) return 0;

  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  if (Math.abs(mean) < 0.001) return 0;

  const variance = signal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / signal.length;
  const stdDev = Math.sqrt(variance);

  return Math.min(1, Math.abs(stdDev / mean));
}

/**
 * Calculate modifiers based on stability
 */
function calculateModifiers(
  stabilityScore: number,
  stabilityClass: 'Stable' | 'Variable' | 'Unstable',
  scanAccepted: boolean
): TechniqueModifiers {
  let confidenceAdjustment = 0;
  let ebraPersistenceWeight = 0;
  let scanGateWeight = 1;

  if (stabilityClass === 'Stable') {
    confidenceAdjustment = MAX_CONFIDENCE_BOOST;
    ebraPersistenceWeight = 0;
    scanGateWeight = 1;
  } else if (stabilityClass === 'Unstable') {
    confidenceAdjustment = MAX_CONFIDENCE_PENALTY;
    ebraPersistenceWeight = MAX_EBRA_PERSISTENCE_WEIGHT;
    scanGateWeight = 0; // Reject scan
  } else {
    // Variable
    confidenceAdjustment = MAX_CONFIDENCE_PENALTY * 0.5;
    ebraPersistenceWeight = MAX_EBRA_PERSISTENCE_WEIGHT * 0.5;
    scanGateWeight = 0.7;
  }

  return {
    confidenceAdjustment,
    ebraAmplification: ebraPersistenceWeight, // ISSI affects persistence, not direct amplification
    scanGateWeight,
    riskBandInfluence: {}, // ISSI doesn't influence specific risk bands
  };
}

export default computeISSI;
