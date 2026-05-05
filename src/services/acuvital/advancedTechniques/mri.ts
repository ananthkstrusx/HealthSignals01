/**
 * Micro-Recovery Index (MRI)
 * 
 * Measures how quickly the body returns to baseline after micro-perturbations,
 * revealing physiological reserve.
 * 
 * SAFETY RULES:
 * - MUST measure recovery time after natural micro-perturbations
 * - Faster recovery indicates higher physiological reserve
 * - Slowing recovery over time indicates reserve depletion
 * - MUST NOT depend on absolute BP or HR values
 * - MUST influence EBRA reserve assessment
 * - MUST be interpreted longitudinally, not from a single scan
 * - MUST surface recovery trends when EBRA instability is present
 * 
 * Camera signals used:
 * - rPPG amplitude recovery slope
 * - HR normalization time
 * - Perfusion stabilization after blink/breath/posture micro-shift
 */

import type { TechniqueInput, TechniqueResult, TechniqueModifiers } from './types';
import { EMPTY_MODIFIERS } from './types';

export interface MRIInternalState {
  [key: string]: unknown;
  recoveryCapacityIndex: number;
  trendDirection: 'improving' | 'stable' | 'declining';
  sessionsAnalyzed: number;
  recoverySlope: number;
  normalizationTimeMs: number;
}

export interface MRIResult extends TechniqueResult {
  name: 'MRI';
  internal: MRIInternalState;
}

/** Status labels for UI display (no numeric values) */
export type MRIStatusLabel = 'Strong' | 'Normal' | 'Slowing' | 'Depleted' | 'Awaiting Data';

/**
 * Get user-safe status label from internal recovery index
 */
export function getMRIStatusLabel(recoveryIndex: number, sessionsAnalyzed: number): MRIStatusLabel {
  if (sessionsAnalyzed < 3) return 'Awaiting Data';
  if (recoveryIndex >= 0.75) return 'Strong';
  if (recoveryIndex >= 0.50) return 'Normal';
  if (recoveryIndex >= 0.25) return 'Slowing';
  return 'Depleted';
}

/**
 * Get user-safe context message based on status
 */
export function getMRIContextMessage(status: MRIStatusLabel, trendDirection: string): string {
  switch (status) {
    case 'Strong':
      return 'Perfusion returns to baseline quickly • Indicates healthy physiological reserve';
    case 'Normal':
      return 'Recovery patterns within expected range • Adequate adaptive capacity';
    case 'Slowing':
      return 'Perfusion takes longer to normalize • Pattern often precedes fatigue accumulation';
    case 'Depleted':
      return 'Extended recovery windows detected • Consider rest and recovery optimization';
    case 'Awaiting Data':
      return 'Requires at least 3 sessions for longitudinal assessment';
    default:
      return 'Recovery capacity being evaluated';
  }
}

/**
 * Compute Micro-Recovery Index from optical signals
 * 
 * Analyzes rPPG amplitude recovery after natural micro-perturbations
 */
export default async function computeMRI(input: TechniqueInput): Promise<MRIResult> {
  const startTime = performance.now();
  
  try {
    // Validate inputs
    if (!input.normalizedOD?.G || input.normalizedOD.G.length < 30) {
      return createFailedMRIResult('Insufficient signal data');
    }
    
    if (input.sqiScore < 0.35) {
      return createFailedMRIResult('Signal quality too low');
    }
    
    // Extract recovery characteristics from green channel
    const greenChannel = input.normalizedOD.G;
    const recoverySlope = calculateRecoverySlope(greenChannel);
    const normalizationTimeMs = calculateNormalizationTime(greenChannel, input.samplingRate);
    
    // Compute recovery capacity index (0-1)
    // Faster recovery slope + shorter normalization time = higher capacity
    const slopeScore = Math.min(1, Math.max(0, recoverySlope * 2));
    const timeScore = Math.min(1, Math.max(0, 1 - (normalizationTimeMs / 5000)));
    const recoveryCapacityIndex = (slopeScore * 0.6 + timeScore * 0.4);
    
    // Apply SQI weighting
    const sqiWeight = Math.max(0.5, input.sqiScore);
    const adjustedRecoveryIndex = recoveryCapacityIndex * sqiWeight;
    
    // Compute modifiers for EBRA integration
    const modifiers = calculateMRIModifiers(adjustedRecoveryIndex);
    
    const computeTimeMs = performance.now() - startTime;
    
    return {
      name: 'MRI',
      computed: true,
      modifiers,
      metadata: {
        computedAt: new Date(),
        inputsUsed: ['normalizedOD.G', 'sqiScore', 'samplingRate'],
        version: '1.0.0',
        computeTimeMs,
      },
      internal: {
        recoveryCapacityIndex: adjustedRecoveryIndex,
        trendDirection: 'stable', // Requires longitudinal data to determine
        sessionsAnalyzed: 1, // Single scan baseline
        recoverySlope,
        normalizationTimeMs,
      },
    };
  } catch (error) {
    return createFailedMRIResult(error instanceof Error ? error.message : 'Unknown error');
  }
}

/**
 * Calculate recovery slope from signal amplitude variations
 */
function calculateRecoverySlope(signal: number[]): number {
  if (signal.length < 10) return 0.5;
  
  // Find local perturbations (peaks/troughs)
  const perturbations: number[] = [];
  for (let i = 1; i < signal.length - 1; i++) {
    const prev = signal[i - 1];
    const curr = signal[i];
    const next = signal[i + 1];
    
    // Detect local extrema
    if ((curr > prev && curr > next) || (curr < prev && curr < next)) {
      perturbations.push(i);
    }
  }
  
  if (perturbations.length < 2) return 0.5;
  
  // Calculate average recovery slope after perturbations
  let totalSlope = 0;
  let count = 0;
  
  for (let i = 0; i < perturbations.length - 1; i++) {
    const pertIdx = perturbations[i];
    const nextPertIdx = perturbations[i + 1];
    
    // Calculate recovery between perturbations
    const windowSize = Math.min(5, nextPertIdx - pertIdx);
    if (windowSize >= 2) {
      const startVal = Math.abs(signal[pertIdx]);
      const endVal = Math.abs(signal[pertIdx + windowSize]);
      const slope = (startVal - endVal) / windowSize;
      totalSlope += Math.abs(slope);
      count++;
    }
  }
  
  return count > 0 ? Math.min(1, totalSlope / count * 10) : 0.5;
}

/**
 * Calculate time for signal to normalize after perturbation
 */
function calculateNormalizationTime(signal: number[], samplingRate: number): number {
  if (signal.length < 30) return 2000; // Default 2 seconds
  
  // Calculate signal variance
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  const variance = signal.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / signal.length;
  const stdDev = Math.sqrt(variance);
  
  // Find how long it takes to return within 1 stdDev of mean
  let consecutiveNormal = 0;
  const threshold = stdDev * 0.5;
  
  for (let i = signal.length - 1; i >= 0; i--) {
    if (Math.abs(signal[i] - mean) <= threshold) {
      consecutiveNormal++;
    } else {
      break;
    }
  }
  
  // Convert to milliseconds
  const normalizedSamples = signal.length - consecutiveNormal;
  const normalizationTimeMs = (normalizedSamples / samplingRate) * 1000;
  
  return Math.min(5000, Math.max(500, normalizationTimeMs));
}

/**
 * Calculate modifiers for EBRA integration
 */
function calculateMRIModifiers(recoveryIndex: number): TechniqueModifiers {
  // Low recovery capacity amplifies EBRA risk
  const ebraAmplification = (1 - recoveryIndex) * 0.08; // Max 0.08 contribution
  
  // Recovery affects confidence in reserve assessment
  const confidenceAdjustment = (recoveryIndex - 0.5) * 0.06; // -0.03 to +0.03
  
  return {
    confidenceAdjustment: Math.max(-0.15, Math.min(0.15, confidenceAdjustment)),
    ebraAmplification: Math.max(0, Math.min(0.30, ebraAmplification)),
    scanGateWeight: 1.0,
    riskBandInfluence: {
      vitals: recoveryIndex < 0.4 ? 0.9 : 1.0,
    },
  };
}

/**
 * Create a failed MRI result
 */
function createFailedMRIResult(error: string): MRIResult {
  return {
    name: 'MRI',
    computed: false,
    modifiers: EMPTY_MODIFIERS,
    metadata: {
      computedAt: new Date(),
      inputsUsed: [],
      version: '1.0.0',
      computeTimeMs: 0,
    },
    internal: {
      recoveryCapacityIndex: 0,
      trendDirection: 'stable',
      sessionsAnalyzed: 0,
      recoverySlope: 0,
      normalizationTimeMs: 0,
    },
  };
}
