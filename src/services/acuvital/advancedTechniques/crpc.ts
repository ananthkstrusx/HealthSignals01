/**
 * AcuVital One - Cross-ROI Phase Coherence (CRPC)
 * 
 * Measures phase alignment of pulse signals across multiple facial ROIs.
 * 
 * SAFETY:
 * - CRPC operates only AFTER temporal smoothing
 * - Does NOT expose phase values to UI
 * - Only enhances TOI confidence and EBRA amplification
 */

import type { TechniqueInput, CRPCResult, TechniqueModifiers } from './types';
import { createFailedResult } from './types';

const VERSION = '1.0.0';

// Coherence thresholds
const HIGH_COHERENCE_THRESHOLD = 0.85;
const LOW_COHERENCE_THRESHOLD = 0.5;
const ASYMMETRY_THRESHOLD = 0.3; // Significant left-right asymmetry

// Modifier bounds
const MAX_CONFIDENCE_BOOST = 0.12;
const MAX_CONFIDENCE_PENALTY = -0.12;
const MAX_EBRA_AMPLIFICATION = 0.15;

/**
 * Compute Cross-ROI Phase Coherence
 * 
 * Analyzes phase alignment between forehead, left cheek, and right cheek ROIs.
 */
export async function computeCRPC(input: TechniqueInput): Promise<CRPCResult> {
  const startTime = performance.now();
  const inputsUsed: string[] = [];

  try {
    // Validate required inputs
    if (!input.roiPhaseData) {
      return createFailedResult('CRPC', 'Missing ROI phase data') as CRPCResult;
    }

    const { forehead, leftCheek, rightCheek } = input.roiPhaseData;
    inputsUsed.push('roiPhaseData.forehead', 'roiPhaseData.leftCheek', 'roiPhaseData.rightCheek');

    if (!forehead?.length || !leftCheek?.length || !rightCheek?.length) {
      return createFailedResult('CRPC', 'Insufficient ROI phase samples') as CRPCResult;
    }

    // Compute pairwise phase coherence
    const minLength = Math.min(forehead.length, leftCheek.length, rightCheek.length);
    
    const coherenceForeheadLeft = computePhaseCoherence(
      forehead.slice(0, minLength), 
      leftCheek.slice(0, minLength)
    );
    const coherenceForeheadRight = computePhaseCoherence(
      forehead.slice(0, minLength), 
      rightCheek.slice(0, minLength)
    );
    const coherenceLeftRight = computePhaseCoherence(
      leftCheek.slice(0, minLength), 
      rightCheek.slice(0, minLength)
    );

    // Overall coherence is weighted average (cheek-to-cheek has higher weight)
    const phaseCoherenceScore = (
      coherenceForeheadLeft * 0.25 +
      coherenceForeheadRight * 0.25 +
      coherenceLeftRight * 0.5
    );

    // Detect asymmetry (significant difference between left and right cheeks)
    const asymmetryScore = Math.abs(coherenceForeheadLeft - coherenceForeheadRight);
    const asymmetryDetected = asymmetryScore > ASYMMETRY_THRESHOLD;

    // Calculate modifiers
    const modifiers = calculateModifiers(phaseCoherenceScore, asymmetryDetected);

    const computeTimeMs = performance.now() - startTime;

    return {
      name: 'CRPC',
      computed: true,
      modifiers,
      metadata: {
        computedAt: new Date(),
        inputsUsed,
        version: VERSION,
        computeTimeMs,
      },
      internal: {
        phaseCoherenceScore,
        asymmetryDetected,
      },
    };
  } catch (error) {
    console.error('[CRPC] Computation error:', error);
    return createFailedResult('CRPC', error instanceof Error ? error.message : 'Unknown error') as CRPCResult;
  }
}

/**
 * Compute phase coherence between two signals using cross-correlation
 */
function computePhaseCoherence(signal1: number[], signal2: number[]): number {
  if (signal1.length !== signal2.length || signal1.length < 2) {
    return 0;
  }

  // Normalize signals
  const mean1 = signal1.reduce((a, b) => a + b, 0) / signal1.length;
  const mean2 = signal2.reduce((a, b) => a + b, 0) / signal2.length;
  
  const norm1 = signal1.map(x => x - mean1);
  const norm2 = signal2.map(x => x - mean2);

  // Compute standard deviations
  const std1 = Math.sqrt(norm1.reduce((sum, x) => sum + x * x, 0) / norm1.length);
  const std2 = Math.sqrt(norm2.reduce((sum, x) => sum + x * x, 0) / norm2.length);

  if (std1 === 0 || std2 === 0) {
    return 0;
  }

  // Compute cross-correlation at lag 0 (phase coherence)
  let crossCorr = 0;
  for (let i = 0; i < norm1.length; i++) {
    crossCorr += norm1[i] * norm2[i];
  }
  crossCorr /= (norm1.length * std1 * std2);

  // Convert to 0-1 range (correlation ranges from -1 to 1)
  return (crossCorr + 1) / 2;
}

/**
 * Calculate modifiers based on coherence and asymmetry
 */
function calculateModifiers(coherence: number, asymmetryDetected: boolean): TechniqueModifiers {
  let confidenceAdjustment = 0;
  let ebraAmplification = 0;

  if (coherence > HIGH_COHERENCE_THRESHOLD && !asymmetryDetected) {
    // High coherence, no asymmetry = strong signal, boost confidence
    confidenceAdjustment = MAX_CONFIDENCE_BOOST;
    ebraAmplification = 0;
  } else if (coherence < LOW_COHERENCE_THRESHOLD || asymmetryDetected) {
    // Low coherence or asymmetry = uncertain signal
    confidenceAdjustment = MAX_CONFIDENCE_PENALTY;
    
    if (asymmetryDetected) {
      // Asymmetry may indicate neuro issues, amplify EBRA
      ebraAmplification = MAX_EBRA_AMPLIFICATION;
    } else {
      ebraAmplification = MAX_EBRA_AMPLIFICATION * 0.5;
    }
  } else {
    // Proportional adjustment
    const t = (coherence - LOW_COHERENCE_THRESHOLD) / (HIGH_COHERENCE_THRESHOLD - LOW_COHERENCE_THRESHOLD);
    confidenceAdjustment = MAX_CONFIDENCE_PENALTY + (MAX_CONFIDENCE_BOOST - MAX_CONFIDENCE_PENALTY) * t;
    ebraAmplification = asymmetryDetected ? MAX_EBRA_AMPLIFICATION * 0.3 : 0;
  }

  return {
    confidenceAdjustment,
    ebraAmplification,
    scanGateWeight: 1, // CRPC doesn't gate scans
    riskBandInfluence: {
      neuro: asymmetryDetected ? 0.15 : 0, // Asymmetry influences neuro risk
    },
  };
}

export default computeCRPC;
