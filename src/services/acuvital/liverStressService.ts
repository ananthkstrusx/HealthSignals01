/**
 * Liver Stress Context (LSC) Service
 * 
 * Core computation engine for hepatic load context.
 * Pure functions, deterministic, no side effects.
 * 
 * "LSC observes metabolic and hepatic load patterns — not liver disease, not lab values."
 * 
 * LSC is CDS (Clinical Decision Support), NOT SaMD.
 * No fatty liver diagnosis. No fibrosis staging. No ALT/AST inference.
 */

import { type VolatilityEvent, detectVolatility } from '@/services/acuvital/ebra/volatilityDetection';
import { validatePersistence } from './persistenceValidator';

// ============= TYPES =============

export type LSCState = 'LOW' | 'TRANSIENT' | 'REDUCED_CLEARANCE' | 'PERSISTENT';
export type LSCDirection = 'Improving' | 'Stable' | 'Worsening';

export interface LSCInput {
  postMealInstabilityMarkers: number[];
  circadianFlattening: number;
  nighttimeRecoveryQuality?: number;
  hrvValues: number[];
  reserveDepletionSlopes: number[];
  ebraBand: number;
  scanCount: number;
  scanDays: number;
  sqiPassed: boolean;
  /** Signal presence flags for persistence validation (newest first) */
  instabilityPresence?: boolean[];
  hrvPresence?: boolean[];
}

export interface LSCResult {
  state: LSCState;
  direction: LSCDirection;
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

function checkGating(input: LSCInput): { passed: boolean; reason?: string } {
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

function classifyState(input: LSCInput): LSCState {
  let concernScore = 0;

  // Post-meal instability
  if (input.postMealInstabilityMarkers.length > 0) {
    const meanInstability = computeMean(input.postMealInstabilityMarkers);
    if (meanInstability > 0.6) concernScore += 2;
    else if (meanInstability > 0.3) concernScore += 1;
  }

  // Circadian flattening
  if (input.circadianFlattening > 0.6) concernScore += 2;
  else if (input.circadianFlattening > 0.3) concernScore += 1;

  // Nighttime recovery suppression
  if (input.nighttimeRecoveryQuality !== undefined) {
    if (input.nighttimeRecoveryQuality < 0.3) concernScore += 2;
    else if (input.nighttimeRecoveryQuality < 0.5) concernScore += 1;
  }

  // HRV reduction
  if (input.hrvValues.length >= 3) {
    const hrvSlope = computeSlope(input.hrvValues);
    if (hrvSlope < -0.5) concernScore += 2;
    else if (hrvSlope < -0.2) concernScore += 1;
  }

  // Reserve depletion
  if (input.reserveDepletionSlopes.length >= 2) {
    const meanSlope = computeMean(input.reserveDepletionSlopes);
    if (meanSlope > 0.5) concernScore += 1;
  }

  if (concernScore >= 5) return 'PERSISTENT';
  if (concernScore >= 3) return 'REDUCED_CLEARANCE';
  if (concernScore >= 1) return 'TRANSIENT';
  return 'LOW';
}

function classifyDirection(input: LSCInput): LSCDirection {
  const instabilitySlope = input.postMealInstabilityMarkers.length >= 2 ? computeSlope(input.postMealInstabilityMarkers) : 0;
  const hrvSlope = input.hrvValues.length >= 2 ? computeSlope(input.hrvValues) : 0;
  // For HRV, negative slope = worsening, so invert
  const combined = (instabilitySlope - hrvSlope) / 2;
  if (combined < -0.15) return 'Improving';
  if (combined > 0.15) return 'Worsening';
  return 'Stable';
}

function computeConfidence(input: LSCInput): number {
  let confidence = 0.45;
  if (input.scanCount >= 10) confidence += 0.15;
  else if (input.scanCount >= 7) confidence += 0.10;
  else confidence += 0.05;
  if (input.scanDays >= 7) confidence += 0.15;
  else if (input.scanDays >= 5) confidence += 0.10;
  else confidence += 0.05;
  if (input.nighttimeRecoveryQuality !== undefined) confidence += 0.05;
  if (input.hrvValues.length >= 3) confidence += 0.05;
  if (input.postMealInstabilityMarkers.length >= 3) confidence += 0.05;
  return Math.min(confidence, 0.85);
}

function computeEBRAModifier(state: LSCState, direction: LSCDirection, ebraBand: number, confidence: number): number {
  if (ebraBand === 0) return 0;
  let modifier = 0;
  if (state === 'PERSISTENT') modifier = direction === 'Worsening' ? 0.10 : 0.06;
  else if (state === 'REDUCED_CLEARANCE') modifier = direction === 'Worsening' ? 0.07 : 0.04;
  else if (state === 'TRANSIENT' && direction === 'Worsening') modifier = 0.03;
  return Math.min(modifier * confidence, 0.10);
}

// ============= NARRATIVES =============

const NARRATIVES: Record<LSCState, Record<LSCDirection, string>> = {
  LOW: {
    Improving: 'Metabolic clearance patterns appear favorable and continue to improve.',
    Stable: 'Hepatic load patterns appear low and stable.',
    Worsening: 'Hepatic patterns are currently low, though recent trends show slight changes worth observing.',
  },
  TRANSIENT: {
    Improving: 'Transient metabolic load signals are trending toward resolution.',
    Stable: 'Some metabolic patterns consistent with transient liver stress were observed. Continued observation recommended.',
    Worsening: 'Metabolic patterns consistent with increasing hepatic load are emerging.',
  },
  REDUCED_CLEARANCE: {
    Improving: 'Although clearance efficiency has been reduced, recent patterns suggest gradual improvement.',
    Stable: 'Metabolic patterns consistent with liver stress. Recovery appears slower after meals.',
    Worsening: 'Metabolic patterns consistent with liver stress continue to persist and show worsening trends.',
  },
  PERSISTENT: {
    Improving: 'Persistent hepatic load patterns are observed, though recent trends show early improvement.',
    Stable: 'Sustained metabolic patterns suggest persistent hepatic load.',
    Worsening: 'Persistent and worsening metabolic patterns consistent with increasing hepatic load.',
  },
};

// ============= MAIN COMPUTATION =============

export function computeLSCContext(input: LSCInput): LSCResult {
  const gating = checkGating(input);
  if (!gating.passed) {
    return {
      state: 'LOW', direction: 'Stable', confidence: 0, ebraVigilanceModifier: 0,
      narrative: 'Insufficient data for liver stress context assessment.',
      gatingPassed: false, gatingReason: gating.reason,
    };
  }

  // Persistence validation
  let effectiveInstability = input.postMealInstabilityMarkers;
  let effectiveHRV = input.hrvValues;

  if (input.instabilityPresence) {
    const p = validatePersistence({ signalPresence: input.instabilityPresence });
    if (!p.persistent) effectiveInstability = [];
  }
  if (input.hrvPresence) {
    const p = validatePersistence({ signalPresence: input.hrvPresence });
    if (!p.persistent) effectiveHRV = [];
  }

  const filteredInput = { ...input, postMealInstabilityMarkers: effectiveInstability, hrvValues: effectiveHRV };

  const state = classifyState(filteredInput);
  const direction = classifyDirection(filteredInput);
  const confidence = computeConfidence(input);
  let ebraVigilanceModifier = computeEBRAModifier(state, direction, input.ebraBand, confidence);
  const narrative = NARRATIVES[state][direction];
  const volatilityEvent = detectVolatility(input.postMealInstabilityMarkers);

  if (volatilityEvent?.persisted && volatilityEvent.type === 'spike' &&
      (state === 'REDUCED_CLEARANCE' || state === 'PERSISTENT')) {
    ebraVigilanceModifier = Math.min(ebraVigilanceModifier + 0.01 * confidence, 0.10);
  }

  return { state, direction, confidence, ebraVigilanceModifier, narrative, gatingPassed: true, volatilityEvent };
}

// ============= DISPLAY HELPERS =============

export function getLSCStateLabel(state: LSCState): string {
  switch (state) {
    case 'LOW': return 'Low';
    case 'TRANSIENT': return 'Transient';
    case 'REDUCED_CLEARANCE': return 'Reduced Clearance';
    case 'PERSISTENT': return 'Persistent';
  }
}

export function getLSCStateConfig(state: LSCState): { color: string; bgColor: string; borderColor: string } {
  switch (state) {
    case 'LOW': return { color: 'text-green-700 dark:text-green-400', bgColor: 'bg-green-50 dark:bg-green-900/20', borderColor: 'border-green-200 dark:border-green-800' };
    case 'TRANSIENT': return { color: 'text-blue-700 dark:text-blue-400', bgColor: 'bg-blue-50 dark:bg-blue-900/20', borderColor: 'border-blue-200 dark:border-blue-800' };
    case 'REDUCED_CLEARANCE': return { color: 'text-amber-700 dark:text-amber-400', bgColor: 'bg-amber-50 dark:bg-amber-900/20', borderColor: 'border-amber-200 dark:border-amber-800' };
    case 'PERSISTENT': return { color: 'text-red-700 dark:text-red-400', bgColor: 'bg-red-50 dark:bg-red-900/20', borderColor: 'border-red-200 dark:border-red-800' };
  }
}
