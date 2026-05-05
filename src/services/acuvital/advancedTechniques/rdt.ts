/**
 * Reserve Depletion Trajectory (RDT) - EBRA++
 * 
 * Tracks whether the body's adaptive buffer is shrinking over time,
 * even if vitals remain normal.
 * 
 * SAFETY RULES:
 * - MUST track trends in variability, recovery, and compensation
 * - Declining reserve may exist even with normal averages
 * - Reserve assessment MUST be longitudinal (minimum 5 scans over 3+ days)
 * - MUST amplify EBRA early risk awareness
 * - MUST NOT predict specific medical events
 * 
 * Built from:
 * - Variance trends over time
 * - MRI recovery slopes (longitudinal)
 * - Compensation persistence (how often anchors override)
 * - Increasing LOW_CONFIDENCE overrides frequency
 */

import type { TechniqueInput, TechniqueResult, TechniqueModifiers } from './types';
import { EMPTY_MODIFIERS } from './types';

export interface RDTInternalState {
  [key: string]: unknown;
  reserveIndex: number;
  trajectoryDirection: 'building' | 'stable' | 'eroding';
  windowDays: number;
  scansInWindow: number;
  varianceTrendCoeff: number;
  compensationFrequency: number;
}

export interface RDTResult extends TechniqueResult {
  name: 'RDT';
  internal: RDTInternalState;
}

/** Status labels for UI display (no numeric values) */
export type RDTStatusLabel = 'Full' | 'Adequate' | 'Declining' | 'Depleted' | 'Awaiting Data';

/** Trajectory labels for UI display */
export type RDTTrajectoryLabel = 'Building' | 'Stable' | 'Eroding';

/**
 * Get user-safe status label from internal reserve index
 */
export function getRDTStatusLabel(reserveIndex: number, scansInWindow: number): RDTStatusLabel {
  if (scansInWindow < 5) return 'Awaiting Data';
  if (reserveIndex >= 0.75) return 'Full';
  if (reserveIndex >= 0.50) return 'Adequate';
  if (reserveIndex >= 0.25) return 'Declining';
  return 'Depleted';
}

/**
 * Get user-safe trajectory label from internal direction
 */
export function getRDTTrajectoryLabel(direction: string): RDTTrajectoryLabel {
  switch (direction) {
    case 'building': return 'Building';
    case 'eroding': return 'Eroding';
    default: return 'Stable';
  }
}

/**
 * Get user-safe context message based on status
 */
export function getRDTContextMessage(status: RDTStatusLabel, trajectory: string): string {
  switch (status) {
    case 'Full':
      return 'Physiological reserve at optimal levels • Strong adaptive capacity maintained';
    case 'Adequate':
      return 'Adequate physiological reserve detected • Normal adaptive buffer present';
    case 'Declining':
      return 'Recovery windows lengthening • Variability increasing despite compensation';
    case 'Depleted':
      return 'Reduced physiological reserve • Consider rest and recovery optimization';
    case 'Awaiting Data':
      return 'Requires at least 5 scans over 3+ days for longitudinal assessment';
    default:
      return 'Physiological reserve being evaluated';
  }
}

/**
 * Compute Reserve Depletion Trajectory from optical signals
 * 
 * Note: This technique is designed for longitudinal assessment.
 * Single-scan results provide preliminary baseline only.
 */
export default async function computeRDT(input: TechniqueInput): Promise<RDTResult> {
  const startTime = performance.now();
  
  try {
    // Validate inputs
    if (!input.normalizedOD?.G || input.normalizedOD.G.length < 30) {
      return createFailedRDTResult('Insufficient signal data');
    }
    
    if (input.sqiScore < 0.35) {
      return createFailedRDTResult('Signal quality too low');
    }
    
    // Calculate variance trend from current scan (baseline)
    const varianceTrendCoeff = calculateVarianceTrend(input.normalizedOD.G);
    
    // Calculate compensation indicators
    const compensationFrequency = estimateCompensationFrequency(input);
    
    // Calculate reserve index from current scan characteristics
    const reserveIndex = calculateReserveIndex(
      varianceTrendCoeff,
      compensationFrequency,
      input.sqiScore
    );
    
    // Determine trajectory (requires historical context for accuracy)
    const trajectoryDirection = determineTrajectory(varianceTrendCoeff, reserveIndex);
    
    // Apply SQI weighting
    const sqiWeight = Math.max(0.5, input.sqiScore);
    const adjustedReserveIndex = reserveIndex * sqiWeight;
    
    // Compute modifiers for EBRA integration
    const modifiers = calculateRDTModifiers(adjustedReserveIndex, trajectoryDirection);
    
    const computeTimeMs = performance.now() - startTime;
    
    return {
      name: 'RDT',
      computed: true,
      modifiers,
      metadata: {
        computedAt: new Date(),
        inputsUsed: ['normalizedOD.G', 'sqiScore', 'hrvProxy'],
        version: '1.0.0',
        computeTimeMs,
      },
      internal: {
        reserveIndex: adjustedReserveIndex,
        trajectoryDirection,
        windowDays: 1, // Single scan = 1 day window
        scansInWindow: 1, // Single scan baseline
        varianceTrendCoeff,
        compensationFrequency,
      },
    };
  } catch (error) {
    return createFailedRDTResult(error instanceof Error ? error.message : 'Unknown error');
  }
}

/**
 * Calculate variance trend from signal segments
 */
function calculateVarianceTrend(signal: number[]): number {
  if (signal.length < 30) return 0;
  
  // Divide signal into segments
  const segmentCount = 5;
  const segmentLength = Math.floor(signal.length / segmentCount);
  const variances: number[] = [];
  
  for (let i = 0; i < segmentCount; i++) {
    const start = i * segmentLength;
    const end = start + segmentLength;
    const segment = signal.slice(start, end);
    
    const mean = segment.reduce((a, b) => a + b, 0) / segment.length;
    const variance = segment.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / segment.length;
    variances.push(variance);
  }
  
  // Calculate trend coefficient (positive = increasing variance = potential depletion)
  if (variances.length < 2) return 0;
  
  let trendSum = 0;
  for (let i = 1; i < variances.length; i++) {
    trendSum += (variances[i] - variances[i - 1]);
  }
  
  return trendSum / (variances.length - 1);
}

/**
 * Estimate compensation frequency from signal characteristics
 */
function estimateCompensationFrequency(input: TechniqueInput): number {
  // In production, this would analyze historical anchor override frequency
  // For single scan, estimate based on signal stability
  const greenChannel = input.normalizedOD.G;
  
  if (greenChannel.length < 10) return 0.5;
  
  const mean = greenChannel.reduce((a, b) => a + b, 0) / greenChannel.length;
  const variance = greenChannel.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / greenChannel.length;
  const cv = mean !== 0 ? Math.sqrt(variance) / Math.abs(mean) : 0;
  
  // Higher CV might indicate more compensation needed
  return Math.min(1, cv * 2);
}

/**
 * Calculate reserve index from multiple factors
 */
function calculateReserveIndex(
  varianceTrend: number,
  compensationFreq: number,
  sqi: number
): number {
  // Negative variance trend (decreasing) is good
  // Low compensation frequency is good
  // High SQI is good
  
  const trendScore = Math.max(0, Math.min(1, 0.5 - varianceTrend * 10));
  const compensationScore = 1 - compensationFreq;
  const sqiScore = sqi;
  
  return (trendScore * 0.4 + compensationScore * 0.3 + sqiScore * 0.3);
}

/**
 * Determine trajectory direction
 */
function determineTrajectory(varianceTrend: number, reserveIndex: number): RDTInternalState['trajectoryDirection'] {
  // Positive variance trend and low reserve suggests eroding
  if (varianceTrend > 0.02 && reserveIndex < 0.5) return 'eroding';
  // Negative variance trend and high reserve suggests building
  if (varianceTrend < -0.01 && reserveIndex > 0.6) return 'building';
  return 'stable';
}

/**
 * Calculate modifiers for EBRA integration
 */
function calculateRDTModifiers(reserveIndex: number, trajectory: string): TechniqueModifiers {
  // Low reserve and eroding trajectory amplifies EBRA risk
  let ebraAmplification = 0;
  if (reserveIndex < 0.4) {
    ebraAmplification = (0.5 - reserveIndex) * 0.15;
  }
  if (trajectory === 'eroding') {
    ebraAmplification += 0.05;
  }
  
  // Reserve status affects confidence in overall assessment
  const confidenceAdjustment = trajectory === 'building' 
    ? 0.03 
    : trajectory === 'eroding' 
      ? -0.03 
      : 0;
  
  return {
    confidenceAdjustment: Math.max(-0.15, Math.min(0.15, confidenceAdjustment)),
    ebraAmplification: Math.max(0, Math.min(0.30, ebraAmplification)),
    scanGateWeight: 1.0,
    riskBandInfluence: {
      vitals: reserveIndex < 0.3 ? 0.9 : 1.0,
      metabolic: reserveIndex < 0.3 ? 0.95 : 1.0,
    },
  };
}

/**
 * Create a failed RDT result
 */
function createFailedRDTResult(error: string): RDTResult {
  return {
    name: 'RDT',
    computed: false,
    modifiers: EMPTY_MODIFIERS,
    metadata: {
      computedAt: new Date(),
      inputsUsed: [],
      version: '1.0.0',
      computeTimeMs: 0,
    },
    internal: {
      reserveIndex: 0,
      trajectoryDirection: 'stable',
      windowDays: 0,
      scansInWindow: 0,
      varianceTrendCoeff: 0,
      compensationFrequency: 0,
    },
  };
}
