/**
 * AcuVital One - Respiratory-Cardiac Phase Locking (RCPL)
 * 
 * Measures synchronization between respiratory cycles and cardiac pulse timing.
 * 
 * SAFETY:
 * - RCPL is NOT a diagnostic respiratory metric
 * - Does NOT expose coupling values to UI
 * - Only strengthens respiratory risk cues and amplifies EBRA
 */

import type { TechniqueInput, RCPLResult, TechniqueModifiers } from './types';
import { createFailedResult } from './types';

const VERSION = '1.0.0';

// Phase locking thresholds
const STRONG_COUPLING_THRESHOLD = 0.7;
const WEAK_COUPLING_THRESHOLD = 0.4;
const STABILITY_VARIANCE_THRESHOLD = 0.15;

// Modifier bounds
const MAX_CONFIDENCE_BOOST = 0.08;
const MAX_CONFIDENCE_PENALTY = -0.10;
const MAX_EBRA_AMPLIFICATION = 0.20;

/**
 * Compute Respiratory-Cardiac Phase Locking
 * 
 * Analyzes synchronization between respiratory and cardiac rhythms.
 */
export async function computeRCPL(input: TechniqueInput): Promise<RCPLResult> {
  const startTime = performance.now();
  const inputsUsed: string[] = [];

  try {
    // Validate required inputs
    if (!input.respiratorySignal?.length) {
      return createFailedResult('RCPL', 'Missing respiratory signal') as RCPLResult;
    }
    inputsUsed.push('respiratorySignal');

    if (!input.pulseTiming?.forehead?.length) {
      // Fallback to normalized OD green channel for pulse
      if (!input.normalizedOD?.G?.length) {
        return createFailedResult('RCPL', 'Missing pulse signal') as RCPLResult;
      }
      inputsUsed.push('normalizedOD.G');
    } else {
      inputsUsed.push('pulseTiming.forehead');
    }

    const respSignal = input.respiratorySignal;
    const pulseSignal = input.pulseTiming?.forehead || input.normalizedOD.G;

    // Ensure signals are comparable length
    const minLength = Math.min(respSignal.length, pulseSignal.length);
    const respSampled = respSignal.slice(0, minLength);
    const pulseSampled = pulseSignal.slice(0, minLength);

    // Compute Phase Locking Value (PLV)
    const phaseLockingStrength = computePhaseLockingValue(respSampled, pulseSampled);

    // Compute coupling stability (variance of instantaneous phase difference)
    const couplingStability = computeCouplingStability(respSampled, pulseSampled);
    const couplingStabilityFlag = couplingStability < STABILITY_VARIANCE_THRESHOLD;

    // Calculate modifiers
    const modifiers = calculateModifiers(phaseLockingStrength, couplingStabilityFlag);

    const computeTimeMs = performance.now() - startTime;

    return {
      name: 'RCPL',
      computed: true,
      modifiers,
      metadata: {
        computedAt: new Date(),
        inputsUsed,
        version: VERSION,
        computeTimeMs,
      },
      internal: {
        phaseLockingStrength,
        couplingStabilityFlag,
      },
    };
  } catch (error) {
    console.error('[RCPL] Computation error:', error);
    return createFailedResult('RCPL', error instanceof Error ? error.message : 'Unknown error') as RCPLResult;
  }
}

/**
 * Compute Phase Locking Value between two signals
 * Uses Hilbert transform approximation for instantaneous phase
 */
function computePhaseLockingValue(signal1: number[], signal2: number[]): number {
  if (signal1.length < 4 || signal2.length < 4) {
    return 0.5; // Default for insufficient data
  }

  // Approximate instantaneous phase using analytic signal approach
  const phase1 = extractInstantaneousPhase(signal1);
  const phase2 = extractInstantaneousPhase(signal2);

  // PLV = |mean(e^(i*phaseDiff))|
  let realSum = 0;
  let imagSum = 0;

  for (let i = 0; i < phase1.length; i++) {
    const phaseDiff = phase1[i] - phase2[i];
    realSum += Math.cos(phaseDiff);
    imagSum += Math.sin(phaseDiff);
  }

  const meanReal = realSum / phase1.length;
  const meanImag = imagSum / phase1.length;
  
  return Math.sqrt(meanReal * meanReal + meanImag * meanImag);
}

/**
 * Extract instantaneous phase using quadrature approximation
 */
function extractInstantaneousPhase(signal: number[]): number[] {
  // Simple quadrature approximation (derivative-based)
  const phases: number[] = [];
  
  // Normalize signal
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  const normalized = signal.map(x => x - mean);
  
  for (let i = 1; i < normalized.length - 1; i++) {
    // Approximate derivative (Hilbert-like)
    const derivative = (normalized[i + 1] - normalized[i - 1]) / 2;
    
    // Phase from atan2
    const phase = Math.atan2(derivative, normalized[i]);
    phases.push(phase);
  }
  
  // Pad ends
  phases.unshift(phases[0] || 0);
  phases.push(phases[phases.length - 1] || 0);
  
  return phases;
}

/**
 * Compute variance of phase difference (coupling stability)
 */
function computeCouplingStability(signal1: number[], signal2: number[]): number {
  const phase1 = extractInstantaneousPhase(signal1);
  const phase2 = extractInstantaneousPhase(signal2);
  
  const phaseDiffs = phase1.map((p, i) => {
    let diff = p - phase2[i];
    // Wrap to [-pi, pi]
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    return diff;
  });
  
  const mean = phaseDiffs.reduce((a, b) => a + b, 0) / phaseDiffs.length;
  const variance = phaseDiffs.reduce((sum, d) => sum + Math.pow(d - mean, 2), 0) / phaseDiffs.length;
  
  // Normalize variance (circular variance approximation)
  return Math.min(1, variance / (Math.PI * Math.PI));
}

/**
 * Calculate modifiers based on phase locking and stability
 */
function calculateModifiers(plv: number, stable: boolean): TechniqueModifiers {
  let confidenceAdjustment = 0;
  let ebraAmplification = 0;

  if (plv > STRONG_COUPLING_THRESHOLD && stable) {
    // Strong, stable coupling = good cardiorespiratory synchrony
    confidenceAdjustment = MAX_CONFIDENCE_BOOST;
    ebraAmplification = 0;
  } else if (plv < WEAK_COUPLING_THRESHOLD) {
    // Weak coupling = potential cardiorespiratory stress
    confidenceAdjustment = MAX_CONFIDENCE_PENALTY;
    ebraAmplification = MAX_EBRA_AMPLIFICATION;
  } else {
    // Proportional adjustment
    const t = (plv - WEAK_COUPLING_THRESHOLD) / (STRONG_COUPLING_THRESHOLD - WEAK_COUPLING_THRESHOLD);
    confidenceAdjustment = MAX_CONFIDENCE_PENALTY + (MAX_CONFIDENCE_BOOST - MAX_CONFIDENCE_PENALTY) * t;
    ebraAmplification = stable ? 0 : MAX_EBRA_AMPLIFICATION * (1 - t);
  }

  return {
    confidenceAdjustment,
    ebraAmplification,
    scanGateWeight: 1, // RCPL doesn't gate scans
    riskBandInfluence: {
      respiratory: plv < WEAK_COUPLING_THRESHOLD ? 0.15 : 0,
    },
  };
}

export default computeRCPL;
