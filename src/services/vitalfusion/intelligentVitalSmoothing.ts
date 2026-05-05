/**
 * Intelligent Vital Smoothing Module
 * Applies EMA smoothing based on signal quality with physiological bounds checking
 * 
 * INTEGRATED WITH SMOOTHING GOVERNORS (v1.0.0):
 * - HR, RR, SpO2 smoothing is now governed by spectrasense rules
 * - Forbidden zones block smoothing during motion, speech, lighting changes
 * - Preconditions must be met for post-estimation smoothing
 */

import {
  type SmoothingContext,
  type SmoothingParameter,
  executeGovernedSmoothing,
  createDefaultSmoothingContext,
  isLargeDeviation,
} from './governance/smoothingGovernors';

export interface RawVitals {
  hr: number | null;
  hrv: number | null;
  spo2: number | null;
  respiration: number | null;
  temperature: number | null;
  systolicBP?: number | null;
  diastolicBP?: number | null;
}

export interface SmoothedVitals {
  hr: number | null;
  hrv: number | null;
  spo2: number | null;
  respiration: number | null;
  temperature: number | null;
  systolicBP: number | null;
  diastolicBP: number | null;
}

export interface SmoothingResult {
  smoothedVitals: SmoothedVitals;
  qualityTier: 'high' | 'medium' | 'low';
  boundsViolations: string[];
  appliedAlpha: number;
  governorDecisions: Record<string, { allowed: boolean; reason: string }>;
}

export interface SmoothingContextInput {
  baselineHR?: number | null;
  baselineRR?: number | null;
  baselineSPO2?: number | null;
  userState?: 'RESTING' | 'ACTIVE' | 'SPEAKING' | 'COUGHING' | 'UNKNOWN';
  motionDetected?: boolean;
  lightingChanged?: boolean;
  consistencyPassed?: boolean;
  recentHRValues?: number[];
  recentRRValues?: number[];
  recentSPO2Values?: number[];
}

// Physiological bounds for each vital
const PHYSIOLOGICAL_BOUNDS = {
  hr: { min: 45, max: 180, name: 'Heart Rate' },
  hrv: { min: 10, max: 200, name: 'HRV' },
  spo2: { min: 85, max: 100, name: 'SpO2' },
  respiration: { min: 8, max: 40, name: 'Respiration Rate' },
  temperature: { min: 95.0, max: 104.0, name: 'Temperature' },
  systolicBP: { min: 70, max: 250, name: 'Systolic BP' },
  diastolicBP: { min: 40, max: 150, name: 'Diastolic BP' }
};

// State for tracking previous vitals (for EMA)
let previousSmoothedVitals: SmoothedVitals | null = null;

/**
 * Apply Exponential Moving Average smoothing
 */
function applyEMA(
  currentValue: number | null,
  previousValue: number | null,
  alpha: number
): number | null {
  if (currentValue === null) return previousValue;
  if (previousValue === null) return currentValue;
  
  return alpha * currentValue + (1 - alpha) * previousValue;
}

/**
 * Check if value is within physiological bounds
 */
function isWithinBounds(value: number | null, bounds: { min: number; max: number }): boolean {
  if (value === null) return true;
  return value >= bounds.min && value <= bounds.max;
}

/**
 * Build smoothing context for a specific vital parameter
 */
function buildSmoothingContext(
  parameter: SmoothingParameter,
  currentValue: number | null,
  contextInput: SmoothingContextInput
): SmoothingContext {
  const ctx = createDefaultSmoothingContext(parameter, 'post_estimation');
  
  // Set user state
  ctx.userState = contextInput.userState ?? 'UNKNOWN';
  ctx.motionDetected = contextInput.motionDetected ?? false;
  ctx.lightingChanged = contextInput.lightingChanged ?? false;
  ctx.consistencyPassed = contextInput.consistencyPassed ?? true;
  
  // Set baseline status based on whether we have a baseline
  if (parameter === 'HR' && contextInput.baselineHR != null) {
    ctx.baselineStatus = 'VALID';
    ctx.validScanHistory = contextInput.recentHRValues ?? [];
    if (currentValue != null) {
      ctx.largeDeviationDetected = isLargeDeviation('HR', currentValue, contextInput.baselineHR);
    }
  } else if (parameter === 'RR' && contextInput.baselineRR != null) {
    ctx.baselineStatus = 'VALID';
    ctx.validScanHistory = contextInput.recentRRValues ?? [];
    if (currentValue != null) {
      ctx.largeDeviationDetected = isLargeDeviation('RR', currentValue, contextInput.baselineRR);
    }
  } else if (parameter === 'SPO2' && contextInput.baselineSPO2 != null) {
    ctx.baselineStatus = 'VALID';
    ctx.validScanHistory = contextInput.recentSPO2Values ?? [];
    if (currentValue != null) {
      ctx.largeDeviationDetected = isLargeDeviation('SPO2', currentValue, contextInput.baselineSPO2);
    }
  }
  
  return ctx;
}

/**
 * Apply intelligent smoothing based on signal quality
 * High quality = more responsive (higher alpha)
 * Low quality = more smoothing (lower alpha)
 * 
 * GOVERNED SMOOTHING: HR, RR, SpO2 are now subject to smoothing governors
 */
export function applyIntelligentSmoothing(
  rawVitals: RawVitals,
  signalQuality: number,
  truthOnlyMode: boolean = false,
  contextInput: SmoothingContextInput = {}
): SmoothingResult {
  // Determine alpha based on signal quality
  const alpha = signalQuality > 0.8 ? 0.7 : 
                signalQuality > 0.5 ? 0.5 : 0.3;

  const qualityTier = signalQuality > 0.8 ? 'high' : 
                      signalQuality > 0.5 ? 'medium' : 'low';

  const boundsViolations: string[] = [];
  const governorDecisions: Record<string, { allowed: boolean; reason: string }> = {};

  // ===== GOVERNED SMOOTHING FOR HR =====
  let smoothedHR: number | null = rawVitals.hr;
  if (!truthOnlyMode && rawVitals.hr != null) {
    const hrContext = buildSmoothingContext('HR', rawVitals.hr, contextInput);
    const hrResult = executeGovernedSmoothing(hrContext, rawVitals.hr, 'median_of_last_n_scans');
    governorDecisions['HR'] = { allowed: hrResult.result.allowed, reason: hrResult.result.reason };
    
    if (hrResult.smoothed && hrResult.value != null) {
      // Apply additional EMA on top of governed median
      smoothedHR = applyEMA(hrResult.value, previousSmoothedVitals?.hr ?? null, alpha);
    } else if (hrResult.result.suppressValue) {
      smoothedHR = null;
    } else {
      smoothedHR = applyEMA(rawVitals.hr, previousSmoothedVitals?.hr ?? null, alpha);
    }
  } else if (!truthOnlyMode) {
    smoothedHR = applyEMA(rawVitals.hr, previousSmoothedVitals?.hr ?? null, alpha);
  }

  // ===== GOVERNED SMOOTHING FOR RR =====
  let smoothedRR: number | null = rawVitals.respiration;
  if (!truthOnlyMode && rawVitals.respiration != null) {
    const rrContext = buildSmoothingContext('RR', rawVitals.respiration, contextInput);
    const rrResult = executeGovernedSmoothing(rrContext, rawVitals.respiration, 'median_of_last_n_scans');
    governorDecisions['RR'] = { allowed: rrResult.result.allowed, reason: rrResult.result.reason };
    
    if (rrResult.smoothed && rrResult.value != null) {
      smoothedRR = applyEMA(rrResult.value, previousSmoothedVitals?.respiration ?? null, alpha);
    } else if (rrResult.result.suppressValue) {
      smoothedRR = null;
    } else {
      smoothedRR = applyEMA(rawVitals.respiration, previousSmoothedVitals?.respiration ?? null, alpha);
    }
  } else if (!truthOnlyMode) {
    smoothedRR = applyEMA(rawVitals.respiration, previousSmoothedVitals?.respiration ?? null, alpha);
  }

  // ===== GOVERNED SMOOTHING FOR SPO2 =====
  let smoothedSpO2: number | null = rawVitals.spo2;
  if (!truthOnlyMode && rawVitals.spo2 != null) {
    const spo2Context = buildSmoothingContext('SPO2', rawVitals.spo2, contextInput);
    const spo2Result = executeGovernedSmoothing(spo2Context, rawVitals.spo2, 'median_of_last_n_scans');
    governorDecisions['SPO2'] = { allowed: spo2Result.result.allowed, reason: spo2Result.result.reason };
    
    if (spo2Result.smoothed && spo2Result.value != null) {
      smoothedSpO2 = applyEMA(spo2Result.value, previousSmoothedVitals?.spo2 ?? null, alpha);
    } else if (spo2Result.result.suppressValue) {
      smoothedSpO2 = null;
    } else {
      smoothedSpO2 = applyEMA(rawVitals.spo2, previousSmoothedVitals?.spo2 ?? null, alpha);
    }
  } else if (!truthOnlyMode) {
    smoothedSpO2 = applyEMA(rawVitals.spo2, previousSmoothedVitals?.spo2 ?? null, alpha);
  }

  // Non-governed vitals (HRV, Temperature, BP) - standard EMA
  const smoothedVitals: SmoothedVitals = {
    hr: smoothedHR,
    hrv: truthOnlyMode ? rawVitals.hrv : applyEMA(rawVitals.hrv, previousSmoothedVitals?.hrv ?? null, alpha),
    spo2: smoothedSpO2,
    respiration: smoothedRR,
    temperature: rawVitals.temperature, // No smoothing for temperature
    systolicBP: truthOnlyMode ? (rawVitals.systolicBP ?? null) : applyEMA(rawVitals.systolicBP ?? null, previousSmoothedVitals?.systolicBP ?? null, alpha),
    diastolicBP: truthOnlyMode ? (rawVitals.diastolicBP ?? null) : applyEMA(rawVitals.diastolicBP ?? null, previousSmoothedVitals?.diastolicBP ?? null, alpha)
  };

  // Check physiological bounds
  Object.entries(PHYSIOLOGICAL_BOUNDS).forEach(([key, bounds]) => {
    const value = smoothedVitals[key as keyof SmoothedVitals];
    if (value !== null && !isWithinBounds(value, bounds)) {
      boundsViolations.push(`${bounds.name}: ${value} outside [${bounds.min}, ${bounds.max}]`);
      
      if (truthOnlyMode) {
        (smoothedVitals as unknown as Record<string, number | null>)[key] = null;
      } else {
        (smoothedVitals as unknown as Record<string, number | null>)[key] = Math.max(bounds.min, Math.min(bounds.max, value));
      }
    }
  });

  // Update state for next call
  previousSmoothedVitals = { ...smoothedVitals };

  // Log governor decisions summary
  if (Object.keys(governorDecisions).length > 0) {
    console.log('📊 [SmoothingGovernor] Decisions:', governorDecisions);
  }

  return {
    smoothedVitals,
    qualityTier,
    boundsViolations,
    appliedAlpha: alpha,
    governorDecisions
  };
}

/**
 * Reset smoothing state (call at start of new scan)
 */
export function resetSmoothingState(): void {
  previousSmoothedVitals = null;
}

/**
 * Get current smoothing state (for debugging)
 */
export function getSmoothingState(): SmoothedVitals | null {
  return previousSmoothedVitals;
}
