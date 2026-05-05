/**
 * Framingham-Informed Cardiovascular Risk Context (F-CRC) Service
 * 
 * Core computation engine for population-relative cardiovascular context.
 * Pure functions, deterministic, no side effects.
 * 
 * "We use Framingham logic as context, not as a score."
 * 
 * F-CRC is CDS (Clinical Decision Support), NOT SaMD.
 * No Framingham Risk Score calculation.
 * No absolute risk percentages.
 * No event prediction.
 */

// ============= TYPES =============

export type FCRCContextBand = 'BELOW_BASELINE' | 'AT_BASELINE' | 'ABOVE_BASELINE';

export type FCRCDirection = 'Improving' | 'Stable' | 'Worsening';

export interface FCRCInput {
  /** Longitudinal SBP values (anchored, fairness-validated) */
  sbpTrend: number[];
  /** Longitudinal DBP values (anchored, fairness-validated) */
  dbpTrend: number[];
  /** User-declared age */
  age: number;
  /** User-declared sex */
  sex: 'male' | 'female';
  /** Current EBRA band (0-4) */
  ebraBand: number;
  /** Whether nighttime non-dipping is detected */
  isNonDipper?: boolean;
  /** Recovery failure detected */
  recoveryFailure?: boolean;
  /** User-declared BP treatment status */
  onBPTreatment?: boolean;
  /** Number of scans available */
  scanCount: number;
  /** Number of distinct days with scans */
  scanDays: number;
  /** Whether signals have passed SQI gates */
  sqiPassed: boolean;
}

import { type VolatilityEvent, detectVolatility } from '@/services/acuvital/ebra/volatilityDetection';

export interface FCRCResult {
  /** Context band classification */
  contextBand: FCRCContextBand;
  /** Direction of change */
  direction: FCRCDirection;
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
  /** Volatility event detected in SBP trajectory */
  volatilityEvent?: VolatilityEvent | null;
}

// ============= GATING =============

const MIN_SCANS = 5;
const MIN_DAYS = 3;

function checkGating(input: FCRCInput): { passed: boolean; reason?: string } {
  if (input.scanCount < MIN_SCANS) {
    return { passed: false, reason: `Requires ≥${MIN_SCANS} scans (currently ${input.scanCount})` };
  }
  if (input.scanDays < MIN_DAYS) {
    return { passed: false, reason: `Requires ≥${MIN_DAYS} days of data (currently ${input.scanDays})` };
  }
  if (!input.sqiPassed) {
    return { passed: false, reason: 'BP signals have not passed SQI quality gates' };
  }
  if (input.sbpTrend.length < MIN_SCANS) {
    return { passed: false, reason: 'Insufficient longitudinal SBP data' };
  }
  if (input.dbpTrend.length < MIN_SCANS) {
    return { passed: false, reason: 'Insufficient longitudinal DBP data' };
  }
  return { passed: true };
}

// ============= CONTEXT BAND COMPUTATION =============

/**
 * Compute SBP trajectory slope (simple linear regression)
 */
function computeSlope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const xMean = (n - 1) / 2;
  const yMean = values.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - xMean) * (values[i] - yMean);
    den += (i - xMean) ** 2;
  }
  return den === 0 ? 0 : num / den;
}

/**
 * Compute BP variability (coefficient of variation)
 */
function computeVariability(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  if (mean === 0) return 0;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / n;
  return Math.sqrt(variance) / mean;
}

/**
 * Get age-relative SBP baseline (Framingham-style population norms)
 * These are NOT diagnostic thresholds — they are population context anchors.
 */
function getBaselineSBP(age: number, sex: 'male' | 'female'): number {
  // Population-relative baselines (non-diagnostic)
  const baseOffset = sex === 'male' ? 2 : 0;
  if (age < 30) return 115 + baseOffset;
  if (age < 40) return 118 + baseOffset;
  if (age < 50) return 122 + baseOffset;
  if (age < 60) return 128 + baseOffset;
  if (age < 70) return 133 + baseOffset;
  return 138 + baseOffset;
}

/**
 * Classify context band based on longitudinal BP behavior
 */
function classifyContextBand(input: FCRCInput): FCRCContextBand {
  const recentSBP = input.sbpTrend.slice(-5);
  const meanSBP = recentSBP.reduce((a, b) => a + b, 0) / recentSBP.length;
  const baselineSBP = getBaselineSBP(input.age, input.sex);
  
  const sbpSlope = computeSlope(input.sbpTrend);
  const sbpVariability = computeVariability(input.sbpTrend);
  
  // Concern amplifiers
  let concernScore = 0;
  
  // SBP above population baseline
  const sbpDelta = meanSBP - baselineSBP;
  if (sbpDelta > 15) concernScore += 2;
  else if (sbpDelta > 8) concernScore += 1;
  else if (sbpDelta < -5) concernScore -= 1;
  
  // Worsening trajectory
  if (sbpSlope > 0.5) concernScore += 1;
  if (sbpSlope > 1.0) concernScore += 1;
  
  // High variability
  if (sbpVariability > 0.08) concernScore += 1;
  
  // Non-dipping amplifier
  if (input.isNonDipper) concernScore += 1;
  
  // Recovery failure amplifier
  if (input.recoveryFailure) concernScore += 1;
  
  // BP treatment context (treated but still high = more concern)
  if (input.onBPTreatment && sbpDelta > 10) concernScore += 1;
  
  // Stable physiology dampener
  if (sbpSlope >= -0.2 && sbpSlope <= 0.2 && sbpVariability < 0.05) {
    concernScore -= 1;
  }
  
  if (concernScore >= 3) return 'ABOVE_BASELINE';
  if (concernScore <= -1) return 'BELOW_BASELINE';
  return 'AT_BASELINE';
}

/**
 * Determine direction from trajectory
 */
function classifyDirection(input: FCRCInput): FCRCDirection {
  const sbpSlope = computeSlope(input.sbpTrend);
  const dbpSlope = computeSlope(input.dbpTrend);
  const combinedSlope = (sbpSlope + dbpSlope) / 2;
  
  if (combinedSlope < -0.3) return 'Improving';
  if (combinedSlope > 0.3) return 'Worsening';
  return 'Stable';
}

// ============= CONFIDENCE =============

function computeConfidence(input: FCRCInput): number {
  let confidence = 0.5; // Base
  
  // More data = more confidence
  if (input.scanCount >= 10) confidence += 0.15;
  else if (input.scanCount >= 7) confidence += 0.10;
  else confidence += 0.05;
  
  // More days = more confidence
  if (input.scanDays >= 7) confidence += 0.15;
  else if (input.scanDays >= 5) confidence += 0.10;
  else confidence += 0.05;
  
  // Declared age/sex present (always true in typed input)
  confidence += 0.05;
  
  // BP treatment status declared
  if (input.onBPTreatment !== undefined) confidence += 0.05;
  
  // Non-dipping data available
  if (input.isNonDipper !== undefined) confidence += 0.05;
  
  return Math.min(confidence, 0.90); // Cap at 90% — never fully certain
}

// ============= EBRA VIGILANCE MODIFIER =============

function computeEBRAVigilanceModifier(
  band: FCRCContextBand,
  direction: FCRCDirection,
  ebraBand: number,
  confidence: number
): number {
  // Only apply when EBRA is above Stable (band > 0)
  if (ebraBand === 0) return 0;
  
  let modifier = 0;
  
  if (band === 'ABOVE_BASELINE') {
    modifier = 0.05;
    if (direction === 'Worsening') modifier = 0.10;
  } else if (band === 'AT_BASELINE' && direction === 'Worsening') {
    modifier = 0.03;
  }
  
  // Scale by confidence
  modifier *= confidence;
  
  // Clamp to max +0.10
  return Math.min(modifier, 0.10);
}

// ============= NARRATIVE GENERATOR =============

const NARRATIVES: Record<FCRCContextBand, Record<FCRCDirection, string>> = {
  BELOW_BASELINE: {
    Improving: 'Trends indicate improving cardiovascular resilience. Patterns are favorable compared to population norms.',
    Stable: 'Cardiovascular patterns appear favorable and stable compared to similar profiles.',
    Worsening: 'Although currently favorable, recent trends suggest a shift that warrants continued observation.',
  },
  AT_BASELINE: {
    Improving: 'Cardiovascular patterns are trending positively, approaching favorable ranges for similar profiles.',
    Stable: 'This pattern appears stable compared to population norms.',
    Worsening: 'Recent trends suggest gradually increasing cardiovascular strain compared to similar profiles.',
  },
  ABOVE_BASELINE: {
    Improving: 'Although strain is higher than expected for similar profiles, trends indicate gradual improvement.',
    Stable: 'This pattern suggests cardiovascular strain is higher than expected for similar profiles.',
    Worsening: 'Trends indicate increasing cardiovascular strain beyond expected levels for similar profiles.',
  },
};

function generateNarrative(band: FCRCContextBand, direction: FCRCDirection): string {
  return NARRATIVES[band][direction];
}

// ============= MAIN COMPUTATION =============

/**
 * Compute Framingham-Informed Cardiovascular Risk Context
 * 
 * Returns a non-diagnostic, population-relative context assessment.
 * F-CRC provides perspective, not prediction.
 */
export function computeFCRCContext(input: FCRCInput): FCRCResult {
  // Check gating requirements
  const gating = checkGating(input);
  
  if (!gating.passed) {
    return {
      contextBand: 'AT_BASELINE',
      direction: 'Stable',
      confidence: 0,
      ebraVigilanceModifier: 0,
      narrative: 'Insufficient data for cardiovascular context assessment.',
      gatingPassed: false,
      gatingReason: gating.reason,
    };
  }
  
  // Compute context
  const contextBand = classifyContextBand(input);
  const direction = classifyDirection(input);
  const confidence = computeConfidence(input);
  let ebraVigilanceModifier = computeEBRAVigilanceModifier(
    contextBand, direction, input.ebraBand, confidence
  );
  const narrative = generateNarrative(contextBand, direction);
  
  // Volatility detection on SBP trajectory
  const volatilityEvent = detectVolatility(input.sbpTrend);
  
  // Persisted sharp spike in ABOVE_BASELINE adds up to +0.02
  if (volatilityEvent?.persisted && volatilityEvent.magnitude === 'sharp' && contextBand === 'ABOVE_BASELINE') {
    ebraVigilanceModifier = Math.min(ebraVigilanceModifier + 0.02 * confidence, 0.10);
  }
  
  return {
    contextBand,
    direction,
    confidence,
    ebraVigilanceModifier,
    narrative,
    gatingPassed: true,
    volatilityEvent,
  };
}

/**
 * Get display label for context band
 */
export function getContextBandLabel(band: FCRCContextBand): string {
  switch (band) {
    case 'BELOW_BASELINE': return 'Below Baseline';
    case 'AT_BASELINE': return 'Comparable to Baseline';
    case 'ABOVE_BASELINE': return 'Above Baseline';
  }
}

/**
 * Get display color config for context band
 */
export function getContextBandConfig(band: FCRCContextBand): {
  color: string;
  bgColor: string;
  borderColor: string;
} {
  switch (band) {
    case 'BELOW_BASELINE':
      return {
        color: 'text-green-700 dark:text-green-400',
        bgColor: 'bg-green-50 dark:bg-green-900/20',
        borderColor: 'border-green-200 dark:border-green-800',
      };
    case 'AT_BASELINE':
      return {
        color: 'text-blue-700 dark:text-blue-400',
        bgColor: 'bg-blue-50 dark:bg-blue-900/20',
        borderColor: 'border-blue-200 dark:border-blue-800',
      };
    case 'ABOVE_BASELINE':
      return {
        color: 'text-amber-700 dark:text-amber-400',
        bgColor: 'bg-amber-50 dark:bg-amber-900/20',
        borderColor: 'border-amber-200 dark:border-amber-800',
      };
  }
}
