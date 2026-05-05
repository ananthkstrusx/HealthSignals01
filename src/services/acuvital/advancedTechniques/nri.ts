/**
 * Nighttime Recovery Intelligence (NRI)
 * 
 * Assesses whether physiology resets overnight - a key determinant of long-term risk.
 * 
 * SAFETY RULES:
 * - MUST evaluate expected nocturnal BP dipping
 * - MUST assess overnight physiological recovery
 * - Failure to recover overnight increases EBRA risk weighting
 * - MUST NOT normalize values to daytime baselines
 * - MUST be interpreted separately from daytime scans
 * 
 * Camera signals used:
 * - Nocturnal BP trend (from evening/morning scan comparison)
 * - HRV normalization patterns
 * - Perfusion slowing and morning rebound
 * 
 * Gating: Requires AM and PM scans within 24h window
 */

import type { TechniqueInput, TechniqueResult, TechniqueModifiers } from './types';
import { EMPTY_MODIFIERS } from './types';

export interface NRIInternalState {
  [key: string]: unknown;
  recoveryCompletenessScore: number;
  dippingDetected: boolean;
  dataQualityGate: 'sufficient' | 'awaiting_pm' | 'awaiting_am' | 'insufficient';
  scanTimeOfDay: 'morning' | 'afternoon' | 'evening' | 'night' | 'unknown';
  hrvRecoveryIndicator: number;
}

export interface NRIResult extends TechniqueResult {
  name: 'NRI';
  internal: NRIInternalState;
}

/** Status labels for UI display (no numeric values) */
export type NRIStatusLabel = 'Complete' | 'Partial' | 'Incomplete' | 'Non-dipping' | 'Awaiting Data';

/**
 * Get user-safe status label from internal recovery score
 */
export function getNRIStatusLabel(
  recoveryScore: number, 
  dippingDetected: boolean,
  dataQualityGate: string
): NRIStatusLabel {
  if (dataQualityGate !== 'sufficient') return 'Awaiting Data';
  if (!dippingDetected && recoveryScore < 0.4) return 'Non-dipping';
  if (recoveryScore >= 0.75) return 'Complete';
  if (recoveryScore >= 0.45) return 'Partial';
  return 'Incomplete';
}

/**
 * Get user-safe context message based on status
 */
export function getNRIContextMessage(status: NRIStatusLabel, dataGate: string): string {
  if (dataGate === 'awaiting_pm') {
    return 'Evening scan needed to assess overnight recovery patterns';
  }
  if (dataGate === 'awaiting_am') {
    return 'Morning scan needed to complete overnight recovery assessment';
  }
  
  switch (status) {
    case 'Complete':
      return 'Physiology shows expected overnight reset • Healthy recovery pattern detected';
    case 'Partial':
      return 'Partial overnight reset detected • Some recovery metrics suboptimal';
    case 'Incomplete':
      return 'Reduced overnight reset detected • Extended recovery time observed';
    case 'Non-dipping':
      return 'Blood pressure did not show expected dip • Reduced overnight reset detected';
    case 'Awaiting Data':
      return 'Requires both morning and evening scans within 24h for assessment';
    default:
      return 'Nighttime recovery patterns being evaluated';
  }
}

/**
 * Compute Nighttime Recovery Intelligence from optical signals
 * 
 * Note: This technique primarily provides modifiers based on scan timing
 * and signal characteristics. Full assessment requires longitudinal data.
 */
export default async function computeNRI(input: TechniqueInput): Promise<NRIResult> {
  const startTime = performance.now();
  
  try {
    // Validate inputs
    if (!input.normalizedOD?.G || input.normalizedOD.G.length < 30) {
      return createFailedNRIResult('Insufficient signal data');
    }
    
    if (input.sqiScore < 0.35) {
      return createFailedNRIResult('Signal quality too low');
    }
    
    // Determine time of day from scan context
    const scanTimeOfDay = determineScanTimeOfDay();
    
    // Calculate HRV recovery indicator from signal
    const hrvRecoveryIndicator = calculateHRVRecoveryIndicator(
      input.normalizedOD.G,
      input.hrvProxy
    );
    
    // Calculate perfusion recovery characteristics
    const perfusionRecovery = calculatePerfusionRecovery(input.normalizedOD.G);
    
    // Combine into recovery completeness score
    const recoveryCompletenessScore = (hrvRecoveryIndicator * 0.5 + perfusionRecovery * 0.5);
    
    // Estimate dipping based on signal characteristics (simplified)
    // Full implementation would compare AM vs PM scans
    const dippingDetected = scanTimeOfDay === 'morning' && hrvRecoveryIndicator > 0.6;
    
    // Determine data quality gate
    const dataQualityGate = determineDataQualityGate(scanTimeOfDay);
    
    // Apply SQI weighting
    const sqiWeight = Math.max(0.5, input.sqiScore);
    const adjustedRecoveryScore = recoveryCompletenessScore * sqiWeight;
    
    // Compute modifiers for EBRA integration
    const modifiers = calculateNRIModifiers(adjustedRecoveryScore, dippingDetected, dataQualityGate);
    
    const computeTimeMs = performance.now() - startTime;
    
    return {
      name: 'NRI',
      computed: true,
      modifiers,
      metadata: {
        computedAt: new Date(),
        inputsUsed: ['normalizedOD.G', 'hrvProxy', 'sqiScore'],
        version: '1.0.0',
        computeTimeMs,
      },
      internal: {
        recoveryCompletenessScore: adjustedRecoveryScore,
        dippingDetected,
        dataQualityGate,
        scanTimeOfDay,
        hrvRecoveryIndicator,
      },
    };
  } catch (error) {
    return createFailedNRIResult(error instanceof Error ? error.message : 'Unknown error');
  }
}

/**
 * Determine time of day for scan classification
 */
function determineScanTimeOfDay(): NRIInternalState['scanTimeOfDay'] {
  const hour = new Date().getHours();
  
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  if (hour >= 21 || hour < 5) return 'night';
  return 'unknown';
}

/**
 * Calculate HRV recovery indicator from signals
 */
function calculateHRVRecoveryIndicator(greenChannel: number[], hrvProxy?: number[]): number {
  // If HRV proxy is available, use it
  if (hrvProxy && hrvProxy.length >= 10) {
    const variance = calculateVariance(hrvProxy);
    // Higher HRV variance in morning indicates good recovery
    return Math.min(1, variance * 5);
  }
  
  // Otherwise estimate from green channel variability
  const variance = calculateVariance(greenChannel);
  return Math.min(1, Math.max(0, variance * 10 + 0.3));
}

/**
 * Calculate variance of a signal
 */
function calculateVariance(signal: number[]): number {
  if (signal.length < 2) return 0;
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  return signal.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / signal.length;
}

/**
 * Calculate perfusion recovery characteristics
 */
function calculatePerfusionRecovery(signal: number[]): number {
  if (signal.length < 30) return 0.5;
  
  // Calculate signal stability (lower stability might indicate ongoing recovery)
  const variance = calculateVariance(signal);
  const stdDev = Math.sqrt(variance);
  
  // Moderate variance indicates healthy dynamic range
  if (stdDev < 0.01) return 0.4; // Too stable
  if (stdDev > 0.15) return 0.3; // Too variable
  return 0.7 + (0.05 - Math.abs(stdDev - 0.05)) * 3;
}

/**
 * Determine data quality gate based on scan timing
 */
function determineDataQualityGate(timeOfDay: NRIInternalState['scanTimeOfDay']): NRIInternalState['dataQualityGate'] {
  // For single-scan assessment, we can't fully validate AM/PM comparison
  // In production, this would check historical scans
  if (timeOfDay === 'morning') return 'awaiting_pm';
  if (timeOfDay === 'evening' || timeOfDay === 'night') return 'awaiting_am';
  return 'insufficient';
}

/**
 * Calculate modifiers for EBRA integration
 */
function calculateNRIModifiers(
  recoveryScore: number, 
  dippingDetected: boolean,
  dataQualityGate: string
): TechniqueModifiers {
  // If data is insufficient, provide minimal modifiers
  if (dataQualityGate !== 'sufficient') {
    return {
      ...EMPTY_MODIFIERS,
      scanGateWeight: 1.0,
    };
  }
  
  // Poor nighttime recovery amplifies EBRA risk
  let ebraAmplification = 0;
  if (recoveryScore < 0.4) {
    ebraAmplification = (0.5 - recoveryScore) * 0.10;
  }
  if (!dippingDetected) {
    ebraAmplification += 0.05;
  }
  
  // Recovery affects confidence in circadian assessment
  const confidenceAdjustment = dippingDetected ? 0.02 : -0.02;
  
  return {
    confidenceAdjustment: Math.max(-0.15, Math.min(0.15, confidenceAdjustment)),
    ebraAmplification: Math.max(0, Math.min(0.30, ebraAmplification)),
    scanGateWeight: 1.0,
    riskBandInfluence: {},
  };
}

/**
 * Create a failed NRI result
 */
function createFailedNRIResult(error: string): NRIResult {
  return {
    name: 'NRI',
    computed: false,
    modifiers: EMPTY_MODIFIERS,
    metadata: {
      computedAt: new Date(),
      inputsUsed: [],
      version: '1.0.0',
      computeTimeMs: 0,
    },
    internal: {
      recoveryCompletenessScore: 0,
      dippingDetected: false,
      dataQualityGate: 'insufficient',
      scanTimeOfDay: 'unknown',
      hrvRecoveryIndicator: 0,
    },
  };
}
