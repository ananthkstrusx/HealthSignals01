/**
 * AcuVital One - Micro-Recovery Analysis (MRA)
 * 
 * Measures how quickly physiological signals return to baseline
 * after micro-perturbations (blink, swallow, breath pause, minor motion).
 * 
 * SAFETY:
 * - Recovery is temporal, NOT event-based
 * - MRA must NOT trigger EBRA alone
 * - Only weights EBRA persistence and informs neuro/autonomic risk
 */

import type { TechniqueInput, MRAResult, TechniqueModifiers } from './types';
import { createFailedResult } from './types';

const VERSION = '1.0.0';

// Recovery analysis parameters
const RECOVERY_WINDOW_SAMPLES = 30; // ~1 second at 30 fps
const BASELINE_PERCENTILE = 0.8; // Target return to 80% of baseline
const MIN_PERTURBATION_THRESHOLD = 0.15; // Minimum deviation to count as perturbation

// Modifier bounds
const MAX_CONFIDENCE_BOOST = 0.08;
const MAX_CONFIDENCE_PENALTY = -0.10;
const MAX_EBRA_WEIGHT = 0.25;
const MAX_NEURO_RISK = 0.15;

/**
 * Compute Micro-Recovery Analysis
 * 
 * Analyzes signal recovery patterns after detected micro-perturbations.
 */
export async function computeMRA(input: TechniqueInput): Promise<MRAResult> {
  const startTime = performance.now();
  const inputsUsed: string[] = [];

  try {
    // Use multiple signal sources for recovery analysis
    const signals: { name: string; data: number[] }[] = [];
    
    if (input.normalizedOD?.G?.length > 0) {
      signals.push({ name: 'normalizedOD.G', data: input.normalizedOD.G });
      inputsUsed.push('normalizedOD.G');
    }
    
    if (input.hrvProxy?.length) {
      signals.push({ name: 'hrvProxy', data: input.hrvProxy });
      inputsUsed.push('hrvProxy');
    }
    
    if (input.respiratorySignal?.length) {
      signals.push({ name: 'respiratorySignal', data: input.respiratorySignal });
      inputsUsed.push('respiratorySignal');
    }
    
    if (input.motionVariance?.length) {
      signals.push({ name: 'motionVariance', data: input.motionVariance });
      inputsUsed.push('motionVariance');
    }

    if (signals.length === 0) {
      return createFailedResult('MRA', 'No signal sources available') as MRAResult;
    }

    // Analyze recovery in each signal
    const recoveryResults = signals.map(sig => analyzeRecovery(sig.data));
    
    // Aggregate recovery metrics
    const avgRecoverySlope = recoveryResults.reduce((sum, r) => sum + r.slope, 0) / recoveryResults.length;
    const avgCompleteness = recoveryResults.reduce((sum, r) => sum + r.completeness, 0) / recoveryResults.length;
    
    // Normalize to 0-1 range
    const recoverySlopeIndex = Math.min(1, Math.max(0, avgRecoverySlope));
    const recoveryCompletenessFlag = avgCompleteness >= BASELINE_PERCENTILE;

    // Calculate modifiers
    const modifiers = calculateModifiers(recoverySlopeIndex, recoveryCompletenessFlag);

    const computeTimeMs = performance.now() - startTime;

    return {
      name: 'MRA',
      computed: true,
      modifiers,
      metadata: {
        computedAt: new Date(),
        inputsUsed,
        version: VERSION,
        computeTimeMs,
      },
      internal: {
        recoverySlopeIndex,
        recoveryCompletenessFlag,
      },
    };
  } catch (error) {
    console.error('[MRA] Computation error:', error);
    return createFailedResult('MRA', error instanceof Error ? error.message : 'Unknown error') as MRAResult;
  }
}

/**
 * Analyze recovery patterns in a signal
 */
function analyzeRecovery(signal: number[]): { slope: number; completeness: number } {
  if (signal.length < RECOVERY_WINDOW_SAMPLES * 2) {
    return { slope: 0.5, completeness: 0.8 }; // Default for insufficient data
  }

  // Compute running baseline (moving average)
  const windowSize = Math.floor(signal.length / 10);
  const baseline = computeRunningBaseline(signal, windowSize);
  
  // Detect perturbations (deviations from baseline)
  const perturbations: { start: number; peak: number; magnitude: number }[] = [];
  let inPerturbation = false;
  let pertStart = 0;
  let pertPeak = 0;
  let pertMagnitude = 0;

  for (let i = 0; i < signal.length; i++) {
    const deviation = Math.abs(signal[i] - baseline[i]) / (Math.abs(baseline[i]) + 0.001);
    
    if (deviation > MIN_PERTURBATION_THRESHOLD) {
      if (!inPerturbation) {
        inPerturbation = true;
        pertStart = i;
        pertPeak = i;
        pertMagnitude = deviation;
      } else if (deviation > pertMagnitude) {
        pertPeak = i;
        pertMagnitude = deviation;
      }
    } else if (inPerturbation) {
      perturbations.push({ start: pertStart, peak: pertPeak, magnitude: pertMagnitude });
      inPerturbation = false;
    }
  }

  if (perturbations.length === 0) {
    // No perturbations = very stable, good recovery by default
    return { slope: 0.9, completeness: 0.95 };
  }

  // Analyze recovery after each perturbation
  const recoveryMetrics = perturbations.map(pert => {
    const recoveryStart = pert.peak;
    const recoveryEnd = Math.min(recoveryStart + RECOVERY_WINDOW_SAMPLES, signal.length);
    
    if (recoveryEnd - recoveryStart < 5) {
      return { slope: 0.5, completeness: 0.5 };
    }

    // Measure time to return to 80% of baseline
    const targetValue = baseline[recoveryStart] + (signal[pert.peak] - baseline[recoveryStart]) * (1 - BASELINE_PERCENTILE);
    let recoveryPoint = recoveryEnd;
    
    for (let i = recoveryStart; i < recoveryEnd; i++) {
      const currentDeviation = Math.abs(signal[i] - baseline[Math.min(i, baseline.length - 1)]);
      const targetDeviation = Math.abs(targetValue - baseline[Math.min(i, baseline.length - 1)]);
      
      if (currentDeviation <= targetDeviation) {
        recoveryPoint = i;
        break;
      }
    }

    const recoveryTime = recoveryPoint - recoveryStart;
    const maxRecoveryTime = RECOVERY_WINDOW_SAMPLES;
    
    // Faster recovery = higher slope (normalized 0-1)
    const slope = 1 - (recoveryTime / maxRecoveryTime);
    
    // Check completeness at end of window
    const finalDeviation = Math.abs(signal[recoveryEnd - 1] - baseline[Math.min(recoveryEnd - 1, baseline.length - 1)]);
    const initialDeviation = Math.abs(signal[pert.peak] - baseline[Math.min(pert.peak, baseline.length - 1)]);
    const completeness = initialDeviation > 0 ? 1 - (finalDeviation / initialDeviation) : 1;

    return { slope: Math.max(0, slope), completeness: Math.max(0, completeness) };
  });

  // Average across all perturbations
  const avgSlope = recoveryMetrics.reduce((s, r) => s + r.slope, 0) / recoveryMetrics.length;
  const avgCompleteness = recoveryMetrics.reduce((s, r) => s + r.completeness, 0) / recoveryMetrics.length;

  return { slope: avgSlope, completeness: avgCompleteness };
}

/**
 * Compute running baseline using moving average
 */
function computeRunningBaseline(signal: number[], windowSize: number): number[] {
  const halfWindow = Math.floor(windowSize / 2);
  const baseline: number[] = [];

  for (let i = 0; i < signal.length; i++) {
    const start = Math.max(0, i - halfWindow);
    const end = Math.min(signal.length, i + halfWindow);
    const windowSlice = signal.slice(start, end);
    const mean = windowSlice.reduce((a, b) => a + b, 0) / windowSlice.length;
    baseline.push(mean);
  }

  return baseline;
}

/**
 * Calculate modifiers based on recovery metrics
 */
function calculateModifiers(recoverySlopeIndex: number, recoveryComplete: boolean): TechniqueModifiers {
  let confidenceAdjustment = 0;
  let ebraAmplification = 0;

  if (recoverySlopeIndex > 0.7 && recoveryComplete) {
    // Fast and complete recovery = good autonomic response
    confidenceAdjustment = MAX_CONFIDENCE_BOOST;
    ebraAmplification = 0;
  } else if (recoverySlopeIndex < 0.3 || !recoveryComplete) {
    // Slow or incomplete recovery = potential autonomic stress
    confidenceAdjustment = MAX_CONFIDENCE_PENALTY;
    // Note: MRA does NOT directly trigger EBRA, only weights persistence
    ebraAmplification = 0; // Set by EBRA weighting logic, not here
  } else {
    // Proportional adjustment
    const t = (recoverySlopeIndex - 0.3) / 0.4;
    confidenceAdjustment = MAX_CONFIDENCE_PENALTY + (MAX_CONFIDENCE_BOOST - MAX_CONFIDENCE_PENALTY) * t;
  }

  return {
    confidenceAdjustment,
    ebraAmplification,
    scanGateWeight: 1, // MRA doesn't gate scans
    riskBandInfluence: {
      neuro: recoverySlopeIndex < 0.4 ? MAX_NEURO_RISK : 0,
    },
  };
}

export default computeMRA;
