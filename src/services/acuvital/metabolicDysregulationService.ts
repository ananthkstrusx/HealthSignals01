/**
 * Metabolic Dysregulation Context (MDC) Service
 * 
 * Core computation engine for metabolic flexibility context.
 * Pure functions, deterministic, no side effects.
 * 
 * "MDC observes how the body handles metabolic load over time — not glucose, not disease."
 * 
 * MDC is CDS (Clinical Decision Support), NOT SaMD.
 * No glucose measurement. No diabetes diagnosis. Awareness only.
 */

// ============= TYPES =============

export type MDCState = 'WELL_REGULATED' | 'MILD_DYSREGULATION' | 'REDUCED_FLEXIBILITY' | 'PERSISTENT_DYSREGULATION';

export type MDCDirection = 'Improving' | 'Stable' | 'Worsening';

export interface MDCInput {
  /** Post-load HR recovery slopes (negative = recovering, positive = still elevated) */
  hrRecoverySlopes: number[];
  /** Post-load BP instability markers (variance after load events) */
  bpInstabilityMarkers: number[];
  /** Circadian flattening indicator (0 = normal rhythm, 1 = fully flat) */
  circadianFlattening: number;
  /** Whether nighttime non-dipping is detected */
  isNonDipper?: boolean;
  /** Nighttime recovery quality (0 = poor, 1 = excellent) */
  nighttimeRecoveryQuality?: number;
  /** User-declared context available (meals, stress, activity) */
  hasUserDeclaredContext: boolean;
  /** Current EBRA band (0-4) */
  ebraBand: number;
  /** Number of scans available */
  scanCount: number;
  /** Number of distinct days with scans */
  scanDays: number;
  /** Whether signals have passed SQI gates */
  sqiPassed: boolean;
  /** Time-of-day bucket per scan for circadian normalization */
  scanTimeBuckets?: ('morning' | 'afternoon' | 'evening' | 'night')[];
  /** Signal presence flags for persistence validation (newest first) */
  recoveryPresence?: boolean[];
  bpInstabilityPresence?: boolean[];
}

import { type VolatilityEvent, detectVolatility } from '@/services/acuvital/ebra/volatilityDetection';
import { validatePersistence } from './persistenceValidator';

export interface MDCResult {
  /** MDC state classification */
  state: MDCState;
  /** Direction of change */
  direction: MDCDirection;
  /** Confidence score 0-1 */
  confidence: number;
  /** EBRA vigilance modifier (0 to +0.10, additive) */
  ebraVigilanceModifier: number;
  /** Approved narrative text for UI display */
  narrative: string;
  /** Whether gating requirements are met */
  gatingPassed: boolean;
  /** Gating failure reason if not met */
  gatingReason?: string;
  /** Volatility event detected in recovery slopes */
  volatilityEvent?: VolatilityEvent | null;
}

// ============= GATING =============

const MIN_SCANS = 5;
const MIN_DAYS = 3;

function checkGating(input: MDCInput): { passed: boolean; reason?: string } {
  if (input.scanCount < MIN_SCANS) {
    return { passed: false, reason: `Requires ≥${MIN_SCANS} scans (currently ${input.scanCount})` };
  }
  if (input.scanDays < MIN_DAYS) {
    return { passed: false, reason: `Requires ≥${MIN_DAYS} days of data (currently ${input.scanDays})` };
  }
  if (!input.sqiPassed) {
    return { passed: false, reason: 'Signals have not passed SQI quality gates' };
  }
  if (input.hrRecoverySlopes.length < 2) {
    return { passed: false, reason: 'Insufficient recovery slope data for metabolic context' };
  }
  return { passed: true };
}

// ============= COMPUTATION HELPERS =============

/**
 * Compute mean of values
 */
function computeMean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * Compute variability (standard deviation)
 */
function computeVariability(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = computeMean(values);
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Compute slope of values (trend direction)
 */
function computeSlope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const xMean = (n - 1) / 2;
  const yMean = computeMean(values);
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - xMean) * (values[i] - yMean);
    den += (i - xMean) ** 2;
  }
  return den === 0 ? 0 : num / den;
}

// ============= STATE CLASSIFICATION =============

/**
 * Classify MDC state based on recovery behavior and circadian patterns
 */
function classifyState(input: MDCInput): MDCState {
  let dysregulationScore = 0;

  // Recovery slope analysis (negative = good recovery, positive = poor)
  const meanRecoverySlope = computeMean(input.hrRecoverySlopes);
  const recoveryVariability = computeVariability(input.hrRecoverySlopes);

  // Slow recovery
  if (meanRecoverySlope > 0.5) dysregulationScore += 2;
  else if (meanRecoverySlope > 0.2) dysregulationScore += 1;
  else if (meanRecoverySlope < -0.3) dysregulationScore -= 1;

  // Recovery inconsistency
  if (recoveryVariability > 0.4) dysregulationScore += 1;

  // BP instability after load
  if (input.bpInstabilityMarkers.length > 0) {
    const meanInstability = computeMean(input.bpInstabilityMarkers);
    if (meanInstability > 0.6) dysregulationScore += 2;
    else if (meanInstability > 0.3) dysregulationScore += 1;
  }

  // Circadian flattening
  if (input.circadianFlattening > 0.6) dysregulationScore += 2;
  else if (input.circadianFlattening > 0.3) dysregulationScore += 1;

  // Nighttime non-dipping
  if (input.isNonDipper) dysregulationScore += 1;

  // Nighttime recovery quality
  if (input.nighttimeRecoveryQuality !== undefined) {
    if (input.nighttimeRecoveryQuality < 0.3) dysregulationScore += 1;
    else if (input.nighttimeRecoveryQuality > 0.7) dysregulationScore -= 1;
  }

  if (dysregulationScore >= 5) return 'PERSISTENT_DYSREGULATION';
  if (dysregulationScore >= 3) return 'REDUCED_FLEXIBILITY';
  if (dysregulationScore >= 1) return 'MILD_DYSREGULATION';
  return 'WELL_REGULATED';
}

/**
 * Determine direction from recovery trend
 */
function classifyDirection(input: MDCInput): MDCDirection {
  const recoveryTrend = computeSlope(input.hrRecoverySlopes);
  const instabilityTrend = input.bpInstabilityMarkers.length >= 2
    ? computeSlope(input.bpInstabilityMarkers)
    : 0;

  const combinedTrend = (recoveryTrend + instabilityTrend) / 2;

  // Negative trend in recovery slope = improving (recovering faster)
  if (combinedTrend < -0.15) return 'Improving';
  if (combinedTrend > 0.15) return 'Worsening';
  return 'Stable';
}

// ============= CONFIDENCE =============

function computeConfidence(input: MDCInput): number {
  let confidence = 0.45; // Base

  // More data = more confidence
  if (input.scanCount >= 10) confidence += 0.15;
  else if (input.scanCount >= 7) confidence += 0.10;
  else confidence += 0.05;

  // More days = more confidence
  if (input.scanDays >= 7) confidence += 0.15;
  else if (input.scanDays >= 5) confidence += 0.10;
  else confidence += 0.05;

  // User-declared context increases confidence
  if (input.hasUserDeclaredContext) confidence += 0.10;

  // Non-dipping data available
  if (input.isNonDipper !== undefined) confidence += 0.05;

  // Nighttime recovery data available
  if (input.nighttimeRecoveryQuality !== undefined) confidence += 0.05;

  return Math.min(confidence, 0.85); // Cap at 85% — metabolic context is inherently uncertain
}

// ============= EBRA VIGILANCE MODIFIER =============

function computeEBRAVigilanceModifier(
  state: MDCState,
  direction: MDCDirection,
  ebraBand: number,
  confidence: number
): number {
  // Only apply when EBRA is above Stable (band > 0)
  if (ebraBand === 0) return 0;

  let modifier = 0;

  if (state === 'PERSISTENT_DYSREGULATION') {
    modifier = direction === 'Worsening' ? 0.10 : 0.06;
  } else if (state === 'REDUCED_FLEXIBILITY') {
    modifier = direction === 'Worsening' ? 0.07 : 0.04;
  } else if (state === 'MILD_DYSREGULATION' && direction === 'Worsening') {
    modifier = 0.03;
  }

  // Scale by confidence
  modifier *= confidence;

  // Clamp to max +0.10
  return Math.min(modifier, 0.10);
}

// ============= NARRATIVE GENERATOR =============

const NARRATIVES: Record<MDCState, Record<MDCDirection, string>> = {
  WELL_REGULATED: {
    Improving: 'Your body appears to recover efficiently after metabolic load. Recent patterns show continued improvement.',
    Stable: 'Your body appears to recover efficiently after metabolic load. Patterns remain consistent.',
    Worsening: 'Recovery efficiency is currently good, though recent patterns suggest slight changes worth observing.',
  },
  MILD_DYSREGULATION: {
    Improving: 'Recovery patterns show mild variability but are trending toward more consistent responses.',
    Stable: 'Recovery patterns show some variability after metabolic load. Continued observation is recommended.',
    Worsening: 'Recent patterns suggest recovery after metabolic load is becoming less consistent over time.',
  },
  REDUCED_FLEXIBILITY: {
    Improving: 'Although recovery flexibility has been reduced, recent patterns suggest gradual improvement.',
    Stable: 'Recent patterns suggest recovery is slower than usual after meals. Metabolic flexibility appears reduced.',
    Worsening: 'This may indicate reduced metabolic flexibility over time. Recovery patterns continue to show strain.',
  },
  PERSISTENT_DYSREGULATION: {
    Improving: 'Persistent recovery challenges are observed, though recent trends show early signs of improvement.',
    Stable: 'Sustained patterns suggest the body is consistently challenged by metabolic load recovery.',
    Worsening: 'Persistent and worsening recovery patterns suggest increasing difficulty adapting to metabolic load.',
  },
};

function generateNarrative(state: MDCState, direction: MDCDirection): string {
  return NARRATIVES[state][direction];
}

// ============= MAIN COMPUTATION =============

/**
 * Compute Metabolic Dysregulation Context
 * 
 * Returns a non-diagnostic, behavioral context assessment of metabolic flexibility.
 * MDC provides metabolic context, not metabolic conclusions.
 */
export function computeMDCContext(input: MDCInput): MDCResult {
  // Check gating requirements
  const gating = checkGating(input);

  if (!gating.passed) {
    return {
      state: 'WELL_REGULATED',
      direction: 'Stable',
      confidence: 0,
      ebraVigilanceModifier: 0,
      narrative: 'Insufficient data for metabolic context assessment.',
      gatingPassed: false,
      gatingReason: gating.reason,
    };
  }

  // Persistence validation: exclude non-persistent signals
  let effectiveRecovery = input.hrRecoverySlopes;
  let effectiveBPInstability = input.bpInstabilityMarkers;

  if (input.recoveryPresence) {
    const p = validatePersistence({ signalPresence: input.recoveryPresence });
    if (!p.persistent) effectiveRecovery = [];
  }
  if (input.bpInstabilityPresence) {
    const p = validatePersistence({ signalPresence: input.bpInstabilityPresence });
    if (!p.persistent) effectiveBPInstability = [];
  }

  const filteredInput = { ...input, hrRecoverySlopes: effectiveRecovery, bpInstabilityMarkers: effectiveBPInstability };

  // Compute context
  const state = classifyState(filteredInput);
  const direction = classifyDirection(filteredInput);
  const confidence = computeConfidence(input);
  let ebraVigilanceModifier = computeEBRAVigilanceModifier(
    state, direction, input.ebraBand, confidence
  );
  const narrative = generateNarrative(state, direction);

  // Volatility detection on recovery slopes
  const volatilityEvent = detectVolatility(input.hrRecoverySlopes);
  
  // Persisted worsening spike in REDUCED_FLEXIBILITY or worse adds +0.01
  if (volatilityEvent?.persisted && volatilityEvent.type === 'spike' &&
      (state === 'REDUCED_FLEXIBILITY' || state === 'PERSISTENT_DYSREGULATION')) {
    ebraVigilanceModifier = Math.min(ebraVigilanceModifier + 0.01 * confidence, 0.10);
  }

  return {
    state,
    direction,
    confidence,
    ebraVigilanceModifier,
    narrative,
    gatingPassed: true,
    volatilityEvent,
  };
}

// ============= DISPLAY HELPERS =============

/**
 * Get display label for MDC state
 */
export function getMDCStateLabel(state: MDCState): string {
  switch (state) {
    case 'WELL_REGULATED': return 'Well Regulated';
    case 'MILD_DYSREGULATION': return 'Mild Dysregulation';
    case 'REDUCED_FLEXIBILITY': return 'Reduced Flexibility';
    case 'PERSISTENT_DYSREGULATION': return 'Persistent Dysregulation';
  }
}

/**
 * Get display color config for MDC state
 */
export function getMDCStateConfig(state: MDCState): {
  color: string;
  bgColor: string;
  borderColor: string;
} {
  switch (state) {
    case 'WELL_REGULATED':
      return {
        color: 'text-green-700 dark:text-green-400',
        bgColor: 'bg-green-50 dark:bg-green-900/20',
        borderColor: 'border-green-200 dark:border-green-800',
      };
    case 'MILD_DYSREGULATION':
      return {
        color: 'text-blue-700 dark:text-blue-400',
        bgColor: 'bg-blue-50 dark:bg-blue-900/20',
        borderColor: 'border-blue-200 dark:border-blue-800',
      };
    case 'REDUCED_FLEXIBILITY':
      return {
        color: 'text-amber-700 dark:text-amber-400',
        bgColor: 'bg-amber-50 dark:bg-amber-900/20',
        borderColor: 'border-amber-200 dark:border-amber-800',
      };
    case 'PERSISTENT_DYSREGULATION':
      return {
        color: 'text-red-700 dark:text-red-400',
        bgColor: 'bg-red-50 dark:bg-red-900/20',
        borderColor: 'border-red-200 dark:border-red-800',
      };
  }
}
