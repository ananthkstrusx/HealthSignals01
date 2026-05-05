/**
 * Renal Stress Context (RSC) Service
 * 
 * Core computation engine for cardio-renal load context.
 * Pure functions, deterministic, no side effects.
 * 
 * "RSC observes sustained cardio-renal load patterns — not kidney disease, not lab values."
 * 
 * RSC is CDS (Clinical Decision Support), NOT SaMD.
 * No CKD staging. No eGFR/creatinine inference. Awareness only.
 */

import { type VolatilityEvent, detectVolatility } from '@/services/acuvital/ebra/volatilityDetection';
import { validatePersistence } from './persistenceValidator';

// ============= TYPES =============

export type RSCState = 'LOW' | 'TRANSIENT' | 'REDUCED_RESILIENCE' | 'PERSISTENT';
export type RSCDirection = 'Improving' | 'Stable' | 'Worsening';

export interface RSCInput {
  sbpTrend: number[];
  pulsePressureTrend: number[];
  isNonDipper?: boolean;
  nighttimeRecoveryQuality?: number;
  ebraBand: number;
  recoveryFailure?: boolean;
  scanCount: number;
  scanDays: number;
  sqiPassed: boolean;
  /** Time-of-day bucket per scan for circadian normalization */
  scanTimeBuckets?: ('morning' | 'afternoon' | 'evening' | 'night')[];
  /** Signal presence flags for persistence validation (newest first) */
  sbpPresence?: boolean[];
  ppPresence?: boolean[];
}

export interface RSCResult {
  state: RSCState;
  direction: RSCDirection;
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

function checkGating(input: RSCInput): { passed: boolean; reason?: string } {
  if (input.scanCount < MIN_SCANS) return { passed: false, reason: `Requires ≥${MIN_SCANS} scans (currently ${input.scanCount})` };
  if (input.scanDays < MIN_DAYS) return { passed: false, reason: `Requires ≥${MIN_DAYS} days of data (currently ${input.scanDays})` };
  if (!input.sqiPassed) return { passed: false, reason: 'Signals have not passed SQI quality gates' };
  if (input.sbpTrend.length < MIN_SCANS) return { passed: false, reason: 'Insufficient longitudinal SBP data' };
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

function computeVariability(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = computeMean(values);
  if (mean === 0) return 0;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance) / mean;
}

// ============= STATE CLASSIFICATION =============

function classifyState(input: RSCInput): RSCState {
  let concernScore = 0;

  // Sustained SBP elevation
  const recentSBP = input.sbpTrend.slice(-5);
  const meanSBP = computeMean(recentSBP);
  if (meanSBP > 140) concernScore += 2;
  else if (meanSBP > 130) concernScore += 1;

  // Pulse pressure widening
  if (input.pulsePressureTrend.length >= 3) {
    const ppSlope = computeSlope(input.pulsePressureTrend);
    if (ppSlope > 0.5) concernScore += 2;
    else if (ppSlope > 0.2) concernScore += 1;
    const meanPP = computeMean(input.pulsePressureTrend.slice(-5));
    if (meanPP > 60) concernScore += 1;
  }

  // Non-dipping
  if (input.isNonDipper) concernScore += 1;

  // Nighttime recovery degradation
  if (input.nighttimeRecoveryQuality !== undefined) {
    if (input.nighttimeRecoveryQuality < 0.3) concernScore += 2;
    else if (input.nighttimeRecoveryQuality < 0.5) concernScore += 1;
  }

  // EBRA recovery failure
  if (input.recoveryFailure) concernScore += 1;

  if (concernScore >= 5) return 'PERSISTENT';
  if (concernScore >= 3) return 'REDUCED_RESILIENCE';
  if (concernScore >= 1) return 'TRANSIENT';
  return 'LOW';
}

function classifyDirection(input: RSCInput): RSCDirection {
  const sbpSlope = computeSlope(input.sbpTrend);
  const ppSlope = input.pulsePressureTrend.length >= 2 ? computeSlope(input.pulsePressureTrend) : 0;
  const combined = (sbpSlope + ppSlope) / 2;
  if (combined < -0.3) return 'Improving';
  if (combined > 0.3) return 'Worsening';
  return 'Stable';
}

function computeConfidence(input: RSCInput): number {
  let confidence = 0.45;
  if (input.scanCount >= 10) confidence += 0.15;
  else if (input.scanCount >= 7) confidence += 0.10;
  else confidence += 0.05;
  if (input.scanDays >= 7) confidence += 0.15;
  else if (input.scanDays >= 5) confidence += 0.10;
  else confidence += 0.05;
  if (input.isNonDipper !== undefined) confidence += 0.05;
  if (input.nighttimeRecoveryQuality !== undefined) confidence += 0.05;
  if (input.pulsePressureTrend.length >= 3) confidence += 0.05;
  return Math.min(confidence, 0.85);
}

function computeEBRAModifier(state: RSCState, direction: RSCDirection, ebraBand: number, confidence: number): number {
  if (ebraBand === 0) return 0;
  let modifier = 0;
  if (state === 'PERSISTENT') modifier = direction === 'Worsening' ? 0.10 : 0.06;
  else if (state === 'REDUCED_RESILIENCE') modifier = direction === 'Worsening' ? 0.07 : 0.04;
  else if (state === 'TRANSIENT' && direction === 'Worsening') modifier = 0.03;
  return Math.min(modifier * confidence, 0.10);
}

// ============= NARRATIVES =============

const NARRATIVES: Record<RSCState, Record<RSCDirection, string>> = {
  LOW: {
    Improving: 'Cardio-renal load patterns appear favorable and continue to improve.',
    Stable: 'Cardio-renal load patterns appear low and stable.',
    Worsening: 'Cardio-renal patterns are currently low, though recent trends show slight changes worth observing.',
  },
  TRANSIENT: {
    Improving: 'Transient renal load signals are trending toward resolution.',
    Stable: 'Some patterns consistent with transient renal load were observed. Continued observation is recommended.',
    Worsening: 'Patterns consistent with increasing renal load are emerging. Monitor for persistence.',
  },
  REDUCED_RESILIENCE: {
    Improving: 'Although renal resilience has been reduced, recent patterns suggest gradual improvement.',
    Stable: 'Patterns suggest sustained renal load. Resilience to cardio-renal stress appears reduced.',
    Worsening: 'Patterns consistent with increasing renal stress continue to persist and show worsening trends.',
  },
  PERSISTENT: {
    Improving: 'Persistent renal load patterns are observed, though recent trends show early signs of improvement.',
    Stable: 'Sustained patterns suggest persistent cardio-renal load.',
    Worsening: 'Persistent and worsening patterns consistent with increasing cardio-renal load.',
  },
};

// ============= MAIN COMPUTATION =============

export function computeRSCContext(input: RSCInput): RSCResult {
  const gating = checkGating(input);
  if (!gating.passed) {
    return {
      state: 'LOW', direction: 'Stable', confidence: 0, ebraVigilanceModifier: 0,
      narrative: 'Insufficient data for renal stress context assessment.',
      gatingPassed: false, gatingReason: gating.reason,
    };
  }

  // Persistence validation: exclude non-persistent signals from slope computation
  let effectiveSBP = input.sbpTrend;
  let effectivePP = input.pulsePressureTrend;

  if (input.sbpPresence) {
    const sbpPersistence = validatePersistence({ signalPresence: input.sbpPresence });
    if (!sbpPersistence.persistent) {
      effectiveSBP = []; // Exclude from slope computation
    }
  }
  if (input.ppPresence) {
    const ppPersistence = validatePersistence({ signalPresence: input.ppPresence });
    if (!ppPersistence.persistent) {
      effectivePP = [];
    }
  }

  // Use persistence-filtered inputs for classification
  const filteredInput = { ...input, sbpTrend: effectiveSBP, pulsePressureTrend: effectivePP };

  const state = classifyState(filteredInput);
  const direction = classifyDirection(filteredInput);
  const confidence = computeConfidence(input);
  let ebraVigilanceModifier = computeEBRAModifier(state, direction, input.ebraBand, confidence);
  const narrative = NARRATIVES[state][direction];
  const volatilityEvent = detectVolatility(input.sbpTrend);

  if (volatilityEvent?.persisted && volatilityEvent.magnitude === 'sharp' && state === 'PERSISTENT') {
    ebraVigilanceModifier = Math.min(ebraVigilanceModifier + 0.02 * confidence, 0.10);
  }

  return { state, direction, confidence, ebraVigilanceModifier, narrative, gatingPassed: true, volatilityEvent };
}

// ============= DISPLAY HELPERS =============

export function getRSCStateLabel(state: RSCState): string {
  switch (state) {
    case 'LOW': return 'Low';
    case 'TRANSIENT': return 'Transient';
    case 'REDUCED_RESILIENCE': return 'Reduced Resilience';
    case 'PERSISTENT': return 'Persistent';
  }
}

export function getRSCStateConfig(state: RSCState): { color: string; bgColor: string; borderColor: string } {
  switch (state) {
    case 'LOW': return { color: 'text-green-700 dark:text-green-400', bgColor: 'bg-green-50 dark:bg-green-900/20', borderColor: 'border-green-200 dark:border-green-800' };
    case 'TRANSIENT': return { color: 'text-blue-700 dark:text-blue-400', bgColor: 'bg-blue-50 dark:bg-blue-900/20', borderColor: 'border-blue-200 dark:border-blue-800' };
    case 'REDUCED_RESILIENCE': return { color: 'text-amber-700 dark:text-amber-400', bgColor: 'bg-amber-50 dark:bg-amber-900/20', borderColor: 'border-amber-200 dark:border-amber-800' };
    case 'PERSISTENT': return { color: 'text-red-700 dark:text-red-400', bgColor: 'bg-red-50 dark:bg-red-900/20', borderColor: 'border-red-200 dark:border-red-800' };
  }
}
