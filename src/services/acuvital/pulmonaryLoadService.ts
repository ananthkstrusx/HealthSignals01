/**
 * Pulmonary Load Context (PLC) Service
 * 
 * Core computation engine for cardio-respiratory coupling context.
 * Pure functions, deterministic, no side effects.
 * 
 * "PLC observes cardio-respiratory coupling strain — not lung disease, not spirometry."
 * 
 * PLC is CDS (Clinical Decision Support), NOT SaMD.
 * No COPD diagnosis. No lung function staging. No spirometry inference.
 */

import { type VolatilityEvent, detectVolatility } from '@/services/acuvital/ebra/volatilityDetection';
import { validatePersistence } from './persistenceValidator';

// ============= TYPES =============

export type PLCState = 'LOW' | 'TRANSIENT' | 'REDUCED_ADAPTABILITY' | 'PERSISTENT';
export type PLCDirection = 'Improving' | 'Stable' | 'Worsening';

export interface PLCInput {
  hrRecoveryDelays: number[];
  respiratorySinusArrhythmia: number[];
  restingHRTrend: number[];
  vascularReactivityValues: number[];
  activityRecoveryMarkers: number[];
  ebraBand: number;
  scanCount: number;
  scanDays: number;
  sqiPassed: boolean;
  /** Signal presence flags for persistence validation (newest first) */
  recoveryPresence?: boolean[];
  rsaPresence?: boolean[];
}

export interface PLCResult {
  state: PLCState;
  direction: PLCDirection;
  confidence: number;
  ebraVigilanceModifier: number;
  narrative: string;
  gatingPassed: boolean;
  gatingReason?: string;
  volatilityEvent?: VolatilityEvent | null;
}

// ============= HELPERS =============

const MIN_SCANS = 5;
const MIN_DAYS = 3;

function checkGating(input: PLCInput): { passed: boolean; reason?: string } {
  if (input.scanCount < MIN_SCANS) return { passed: false, reason: `Requires ≥${MIN_SCANS} scans (currently ${input.scanCount})` };
  if (input.scanDays < MIN_DAYS) return { passed: false, reason: `Requires ≥${MIN_DAYS} days of data (currently ${input.scanDays})` };
  if (!input.sqiPassed) return { passed: false, reason: 'Signals have not passed SQI quality gates' };
  return { passed: true };
}

function computeMean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function computeSlope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const xMean = (n - 1) / 2;
  const yMean = computeMean(values);
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - xMean) * (values[i] - yMean);
    den += (i - xMean) ** 2;
  }
  return den === 0 ? 0 : num / den;
}

// ============= STATE CLASSIFICATION =============

function classifyState(input: PLCInput): PLCState {
  let concernScore = 0;

  // HR recovery delay
  if (input.hrRecoveryDelays.length > 0) {
    const meanDelay = computeMean(input.hrRecoveryDelays);
    if (meanDelay > 0.7) concernScore += 2;
    else if (meanDelay > 0.4) concernScore += 1;
  }

  // Reduced respiratory sinus arrhythmia
  if (input.respiratorySinusArrhythmia.length > 0) {
    const meanRSA = computeMean(input.respiratorySinusArrhythmia);
    if (meanRSA < 0.2) concernScore += 2;
    else if (meanRSA < 0.4) concernScore += 1;
  }

  // Elevated resting HR trends
  if (input.restingHRTrend.length >= 3) {
    const hrSlope = computeSlope(input.restingHRTrend);
    if (hrSlope > 0.5) concernScore += 2;
    else if (hrSlope > 0.2) concernScore += 1;
  }

  // Vascular reactivity suppression
  if (input.vascularReactivityValues.length > 0) {
    const meanVR = computeMean(input.vascularReactivityValues);
    if (meanVR < 0.3) concernScore += 1;
  }

  // Activity-linked recovery failure
  if (input.activityRecoveryMarkers.length > 0) {
    const meanRecovery = computeMean(input.activityRecoveryMarkers);
    if (meanRecovery > 0.6) concernScore += 2;
    else if (meanRecovery > 0.3) concernScore += 1;
  }

  if (concernScore >= 5) return 'PERSISTENT';
  if (concernScore >= 3) return 'REDUCED_ADAPTABILITY';
  if (concernScore >= 1) return 'TRANSIENT';
  return 'LOW';
}

function classifyDirection(input: PLCInput): PLCDirection {
  const delaySlope = input.hrRecoveryDelays.length >= 2 ? computeSlope(input.hrRecoveryDelays) : 0;
  const rsaSlope = input.respiratorySinusArrhythmia.length >= 2 ? computeSlope(input.respiratorySinusArrhythmia) : 0;
  // For RSA, negative slope = worsening
  const combined = (delaySlope - rsaSlope) / 2;
  if (combined < -0.15) return 'Improving';
  if (combined > 0.15) return 'Worsening';
  return 'Stable';
}

function computeConfidence(input: PLCInput): number {
  let confidence = 0.45;
  if (input.scanCount >= 10) confidence += 0.15;
  else if (input.scanCount >= 7) confidence += 0.10;
  else confidence += 0.05;
  if (input.scanDays >= 7) confidence += 0.15;
  else if (input.scanDays >= 5) confidence += 0.10;
  else confidence += 0.05;
  if (input.respiratorySinusArrhythmia.length >= 3) confidence += 0.05;
  if (input.activityRecoveryMarkers.length >= 3) confidence += 0.05;
  if (input.hrRecoveryDelays.length >= 3) confidence += 0.05;
  return Math.min(confidence, 0.85);
}

function computeEBRAModifier(state: PLCState, direction: PLCDirection, ebraBand: number, confidence: number): number {
  if (ebraBand === 0) return 0;
  let modifier = 0;
  if (state === 'PERSISTENT') modifier = direction === 'Worsening' ? 0.10 : 0.06;
  else if (state === 'REDUCED_ADAPTABILITY') modifier = direction === 'Worsening' ? 0.07 : 0.04;
  else if (state === 'TRANSIENT' && direction === 'Worsening') modifier = 0.03;
  return Math.min(modifier * confidence, 0.10);
}

// ============= NARRATIVES =============

const NARRATIVES: Record<PLCState, Record<PLCDirection, string>> = {
  LOW: {
    Improving: 'Cardio-respiratory coupling patterns appear favorable and continue to improve.',
    Stable: 'Pulmonary load patterns appear low and stable.',
    Worsening: 'Pulmonary patterns are currently low, though recent trends show slight changes worth observing.',
  },
  TRANSIENT: {
    Improving: 'Transient respiratory load signals are trending toward resolution.',
    Stable: 'Some patterns consistent with transient pulmonary load were observed. Continued observation recommended.',
    Worsening: 'Patterns consistent with increasing pulmonary load are emerging.',
  },
  REDUCED_ADAPTABILITY: {
    Improving: 'Although respiratory adaptability has been reduced, recent patterns suggest gradual improvement.',
    Stable: 'Patterns consistent with increased pulmonary load. Recovery after exertion appears delayed.',
    Worsening: 'Cardio-respiratory coupling strain continues to persist and show worsening trends.',
  },
  PERSISTENT: {
    Improving: 'Persistent pulmonary load patterns are observed, though recent trends show early improvement.',
    Stable: 'Sustained patterns suggest persistent cardio-respiratory coupling strain.',
    Worsening: 'Persistent and worsening patterns consistent with increasing pulmonary load.',
  },
};

// ============= MAIN COMPUTATION =============

export function computePLCContext(input: PLCInput): PLCResult {
  const gating = checkGating(input);
  if (!gating.passed) {
    return {
      state: 'LOW', direction: 'Stable', confidence: 0, ebraVigilanceModifier: 0,
      narrative: 'Insufficient data for pulmonary load context assessment.',
      gatingPassed: false, gatingReason: gating.reason,
    };
  }

  // Persistence validation
  let effectiveRecovery = input.hrRecoveryDelays;
  let effectiveRSA = input.respiratorySinusArrhythmia;

  if (input.recoveryPresence) {
    const p = validatePersistence({ signalPresence: input.recoveryPresence });
    if (!p.persistent) effectiveRecovery = [];
  }
  if (input.rsaPresence) {
    const p = validatePersistence({ signalPresence: input.rsaPresence });
    if (!p.persistent) effectiveRSA = [];
  }

  const filteredInput = { ...input, hrRecoveryDelays: effectiveRecovery, respiratorySinusArrhythmia: effectiveRSA };

  const state = classifyState(filteredInput);
  const direction = classifyDirection(filteredInput);
  const confidence = computeConfidence(input);
  let ebraVigilanceModifier = computeEBRAModifier(state, direction, input.ebraBand, confidence);
  const narrative = NARRATIVES[state][direction];
  const volatilityEvent = detectVolatility(input.hrRecoveryDelays);

  if (volatilityEvent?.persisted && volatilityEvent.type === 'spike' &&
      (state === 'REDUCED_ADAPTABILITY' || state === 'PERSISTENT')) {
    ebraVigilanceModifier = Math.min(ebraVigilanceModifier + 0.01 * confidence, 0.10);
  }

  return { state, direction, confidence, ebraVigilanceModifier, narrative, gatingPassed: true, volatilityEvent };
}

// ============= DISPLAY HELPERS =============

export function getPLCStateLabel(state: PLCState): string {
  switch (state) {
    case 'LOW': return 'Low';
    case 'TRANSIENT': return 'Transient';
    case 'REDUCED_ADAPTABILITY': return 'Reduced Adaptability';
    case 'PERSISTENT': return 'Persistent';
  }
}

export function getPLCStateConfig(state: PLCState): { color: string; bgColor: string; borderColor: string } {
  switch (state) {
    case 'LOW': return { color: 'text-green-700 dark:text-green-400', bgColor: 'bg-green-50 dark:bg-green-900/20', borderColor: 'border-green-200 dark:border-green-800' };
    case 'TRANSIENT': return { color: 'text-blue-700 dark:text-blue-400', bgColor: 'bg-blue-50 dark:bg-blue-900/20', borderColor: 'border-blue-200 dark:border-blue-800' };
    case 'REDUCED_ADAPTABILITY': return { color: 'text-amber-700 dark:text-amber-400', bgColor: 'bg-amber-50 dark:bg-amber-900/20', borderColor: 'border-amber-200 dark:border-amber-800' };
    case 'PERSISTENT': return { color: 'text-red-700 dark:text-red-400', bgColor: 'bg-red-50 dark:bg-red-900/20', borderColor: 'border-red-200 dark:border-red-800' };
  }
}
