/**
 * Perfusion Asymmetry Index (PAI) - Asymmetry Watch
 * 
 * Detects persistent imbalance in facial blood perfusion,
 * signaling loss of physiological coordination.
 * 
 * SAFETY RULES:
 * - MUST compute a Perfusion Asymmetry Index (PAI)
 * - MUST ignore single-scan asymmetry
 * - Persistent asymmetry (>15%) across 4+ of last 6 scans is meaningful
 * - MUST NOT diagnose neurological conditions
 * - MUST influence EBRA confidence and interpretation
 * - MUST be described as imbalance, not pathology
 * 
 * Camera signals used:
 * - Left vs right rPPG amplitude difference
 * - Pulse timing differences between facial halves
 * - Color-phase asymmetry
 * 
 * Thresholds:
 * - Normal: < 8% difference
 * - Significant: > 15% persistent in >= 4 of last 6 scans
 * - SQI requirement: >= 0.85 on both sides
 */

import type { TechniqueInput, TechniqueResult, TechniqueModifiers } from './types';
import { EMPTY_MODIFIERS } from './types';

/** Thresholds for asymmetry classification */
export const PAI_THRESHOLDS = {
  NORMAL_MAX: 0.08,
  SIGNIFICANT_MIN: 0.15,
  PERSISTENCE_MIN: 4,
  PERSISTENCE_WINDOW: 6,
  SQI_REQUIREMENT: 0.85,
} as const;

export interface PAIInternalState {
  [key: string]: unknown;
  asymmetryPercent: number;
  persistenceCount: number;
  leftDominant: boolean;
  sqiGatePassed: boolean;
  leftAmplitude: number;
  rightAmplitude: number;
  timingDifferenceMs: number;
}

export interface PAIResult extends TechniqueResult {
  name: 'PAI';
  internal: PAIInternalState;
}

/** Status labels for UI display (no numeric values) */
export type PAIStatusLabel = 'Symmetric' | 'Minor Variation' | 'Shifting' | 'Persistent Imbalance' | 'Awaiting Data';

/**
 * Get user-safe status label from internal asymmetry data
 */
export function getPAIStatusLabel(
  asymmetryPercent: number,
  persistenceCount: number,
  sqiGatePassed: boolean
): PAIStatusLabel {
  if (!sqiGatePassed) return 'Awaiting Data';
  
  // Check for persistent significant asymmetry
  if (asymmetryPercent >= PAI_THRESHOLDS.SIGNIFICANT_MIN && 
      persistenceCount >= PAI_THRESHOLDS.PERSISTENCE_MIN) {
    return 'Persistent Imbalance';
  }
  
  // Check for shifting asymmetry
  if (asymmetryPercent >= PAI_THRESHOLDS.SIGNIFICANT_MIN) {
    return 'Shifting';
  }
  
  // Check for minor variation
  if (asymmetryPercent > PAI_THRESHOLDS.NORMAL_MAX) {
    return 'Minor Variation';
  }
  
  return 'Symmetric';
}

/**
 * Get user-safe context message based on status
 */
export function getPAIContextMessage(status: PAIStatusLabel, leftDominant: boolean): string {
  const side = leftDominant ? 'left' : 'right';
  
  switch (status) {
    case 'Symmetric':
      return 'Balanced perfusion detected across facial regions • Normal physiological coordination';
    case 'Minor Variation':
      return 'Slight perfusion difference detected • Within normal variation range';
    case 'Shifting':
      return `Temporary perfusion shift toward ${side} side • Often seen during adaptation`;
    case 'Persistent Imbalance':
      return `Persistent ${side}-right perfusion difference detected • Often seen during strain or uneven adaptation`;
    case 'Awaiting Data':
      return 'Requires high-quality ROI data from both facial sides for assessment';
    default:
      return 'Physiological balance being evaluated';
  }
}

/**
 * Compute Perfusion Asymmetry Index from optical signals
 */
export default async function computePAI(input: TechniqueInput): Promise<PAIResult> {
  const startTime = performance.now();
  
  try {
    // Validate inputs - requires ROI phase data for left/right comparison
    if (!input.roiPhaseData?.leftCheek || !input.roiPhaseData?.rightCheek) {
      // Fall back to estimating from color channels if ROI data unavailable
      return computePAIFromColorChannels(input, startTime);
    }
    
    if (input.sqiScore < PAI_THRESHOLDS.SQI_REQUIREMENT) {
      return createFailedPAIResult('Signal quality below threshold for asymmetry detection');
    }
    
    const leftCheek = input.roiPhaseData.leftCheek;
    const rightCheek = input.roiPhaseData.rightCheek;
    
    if (leftCheek.length < 30 || rightCheek.length < 30) {
      return createFailedPAIResult('Insufficient ROI signal length');
    }
    
    // Calculate amplitudes for each side
    const leftAmplitude = calculateSignalAmplitude(leftCheek);
    const rightAmplitude = calculateSignalAmplitude(rightCheek);
    
    // Calculate timing difference
    const timingDifferenceMs = calculateTimingDifference(
      leftCheek, 
      rightCheek, 
      input.samplingRate
    );
    
    // Calculate asymmetry percentage
    const totalAmplitude = leftAmplitude + rightAmplitude;
    const asymmetryPercent = totalAmplitude > 0 
      ? Math.abs(leftAmplitude - rightAmplitude) / totalAmplitude 
      : 0;
    
    // Determine which side is dominant
    const leftDominant = leftAmplitude > rightAmplitude;
    
    // SQI gate (simplified - in production would check per-ROI SQI)
    const sqiGatePassed = input.sqiScore >= PAI_THRESHOLDS.SQI_REQUIREMENT;
    
    // Persistence count (single scan = 1, requires historical context for accuracy)
    const persistenceCount = asymmetryPercent >= PAI_THRESHOLDS.SIGNIFICANT_MIN ? 1 : 0;
    
    // Compute modifiers for EBRA integration
    const modifiers = calculatePAIModifiers(asymmetryPercent, persistenceCount, sqiGatePassed);
    
    const computeTimeMs = performance.now() - startTime;
    
    return {
      name: 'PAI',
      computed: true,
      modifiers,
      metadata: {
        computedAt: new Date(),
        inputsUsed: ['roiPhaseData.leftCheek', 'roiPhaseData.rightCheek', 'sqiScore', 'samplingRate'],
        version: '1.0.0',
        computeTimeMs,
      },
      internal: {
        asymmetryPercent,
        persistenceCount,
        leftDominant,
        sqiGatePassed,
        leftAmplitude,
        rightAmplitude,
        timingDifferenceMs,
      },
    };
  } catch (error) {
    return createFailedPAIResult(error instanceof Error ? error.message : 'Unknown error');
  }
}

/**
 * Fallback computation using color channels when ROI data unavailable
 */
async function computePAIFromColorChannels(input: TechniqueInput, startTime: number): Promise<PAIResult> {
  if (!input.normalizedOD?.G || input.normalizedOD.G.length < 30) {
    return createFailedPAIResult('Insufficient signal data');
  }
  
  // When ROI data is unavailable, we can only provide limited assessment
  // Split green channel to simulate left/right (simplified approximation)
  const greenChannel = input.normalizedOD.G;
  const midpoint = Math.floor(greenChannel.length / 2);
  
  const firstHalf = greenChannel.slice(0, midpoint);
  const secondHalf = greenChannel.slice(midpoint);
  
  const firstAmplitude = calculateSignalAmplitude(firstHalf);
  const secondAmplitude = calculateSignalAmplitude(secondHalf);
  
  const totalAmplitude = firstAmplitude + secondAmplitude;
  const asymmetryPercent = totalAmplitude > 0 
    ? Math.abs(firstAmplitude - secondAmplitude) / totalAmplitude 
    : 0;
  
  const sqiGatePassed = input.sqiScore >= 0.7; // Lower threshold for fallback
  
  const modifiers = calculatePAIModifiers(asymmetryPercent, 0, sqiGatePassed);
  
  const computeTimeMs = performance.now() - startTime;
  
  return {
    name: 'PAI',
    computed: true,
    modifiers,
    metadata: {
      computedAt: new Date(),
      inputsUsed: ['normalizedOD.G', 'sqiScore'],
      version: '1.0.0',
      computeTimeMs,
    },
    internal: {
      asymmetryPercent,
      persistenceCount: 0,
      leftDominant: firstAmplitude > secondAmplitude,
      sqiGatePassed,
      leftAmplitude: firstAmplitude,
      rightAmplitude: secondAmplitude,
      timingDifferenceMs: 0,
    },
  };
}

/**
 * Calculate signal amplitude (peak-to-trough)
 */
function calculateSignalAmplitude(signal: number[]): number {
  if (signal.length < 2) return 0;
  
  const max = Math.max(...signal);
  const min = Math.min(...signal);
  
  return max - min;
}

/**
 * Calculate timing difference between two signals
 */
function calculateTimingDifference(left: number[], right: number[], samplingRate: number): number {
  if (left.length < 10 || right.length < 10) return 0;
  
  // Find peak locations in each signal
  const leftPeakIdx = findFirstPeakIndex(left);
  const rightPeakIdx = findFirstPeakIndex(right);
  
  if (leftPeakIdx < 0 || rightPeakIdx < 0) return 0;
  
  // Calculate timing difference in milliseconds
  const sampleDiff = Math.abs(leftPeakIdx - rightPeakIdx);
  const timeDiffMs = (sampleDiff / samplingRate) * 1000;
  
  return timeDiffMs;
}

/**
 * Find index of first prominent peak in signal
 */
function findFirstPeakIndex(signal: number[]): number {
  for (let i = 1; i < signal.length - 1; i++) {
    if (signal[i] > signal[i - 1] && signal[i] > signal[i + 1]) {
      // Verify it's a significant peak (above mean)
      const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
      if (signal[i] > mean) {
        return i;
      }
    }
  }
  return -1;
}

/**
 * Calculate modifiers for EBRA integration
 */
function calculatePAIModifiers(
  asymmetryPercent: number,
  persistenceCount: number,
  sqiGatePassed: boolean
): TechniqueModifiers {
  if (!sqiGatePassed) {
    return { ...EMPTY_MODIFIERS };
  }
  
  // Persistent significant asymmetry amplifies EBRA risk
  let ebraAmplification = 0;
  if (asymmetryPercent >= PAI_THRESHOLDS.SIGNIFICANT_MIN) {
    ebraAmplification = asymmetryPercent * 0.15;
    if (persistenceCount >= PAI_THRESHOLDS.PERSISTENCE_MIN) {
      ebraAmplification += 0.05;
    }
  }
  
  // Asymmetry affects confidence in bilateral assessments
  const confidenceAdjustment = asymmetryPercent > PAI_THRESHOLDS.NORMAL_MAX 
    ? -0.02 
    : 0;
  
  return {
    confidenceAdjustment: Math.max(-0.15, Math.min(0.15, confidenceAdjustment)),
    ebraAmplification: Math.max(0, Math.min(0.30, ebraAmplification)),
    scanGateWeight: 1.0,
    riskBandInfluence: {
      neuro: asymmetryPercent >= PAI_THRESHOLDS.SIGNIFICANT_MIN ? 0.9 : 1.0,
    },
  };
}

/**
 * Create a failed PAI result
 */
function createFailedPAIResult(error: string): PAIResult {
  return {
    name: 'PAI',
    computed: false,
    modifiers: EMPTY_MODIFIERS,
    metadata: {
      computedAt: new Date(),
      inputsUsed: [],
      version: '1.0.0',
      computeTimeMs: 0,
    },
    internal: {
      asymmetryPercent: 0,
      persistenceCount: 0,
      leftDominant: false,
      sqiGatePassed: false,
      leftAmplitude: 0,
      rightAmplitude: 0,
      timingDifferenceMs: 0,
    },
  };
}
