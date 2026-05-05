/**
 * PPG Vitals Orchestrator
 * Master validation gate that enforces hierarchical dependency
 * 
 * IF PPG_SQI == INVALID:
 *   HR = NULL, HRV = NULL, SpO₂ = NULL
 *   Hydration = NULL
 *   STOP
 * 
 * IF HR == NULL OR HRV == NULL OR SpO₂ == NULL:
 *   Hydration = NULL
 *   STOP
 */

import { validatePPGSQI, PPGSQIInput, PPGSQIResult } from './ppgSqiGate';
import { computeValidatedHR, classifyMotionState, ValidatedHRResult } from './ppgValidatedHR';
import { computeValidatedHRV, ValidatedHRVResult } from './ppgValidatedHRV';

export interface PPGValidatedVitals {
  hr: number | null;
  hrv: number | null;
  spo2: number | null;
  hydration: number | null;
  sqiValid: boolean;
  validationDetails: PPGSQIResult;
  hrResult: ValidatedHRResult;
  hrvResult: ValidatedHRVResult;
  spo2Result: {
    value: number | null;
    status: 'available' | 'unavailable';
    reason?: string;
    confidence: number;
  };
  hydrationResult: {
    value: number | null;
    status: 'available' | 'unavailable';
    reason?: string;
  };
}

export interface OrchestratorInput extends PPGSQIInput {
  rawSpO2?: number;
  spO2Confidence?: number;
  motionIndex: number;
}

/**
 * Compute all validated vitals with hierarchical dependency enforcement
 * This is the single entry point for PPG-derived vitals
 */
export function computeValidatedVitals(input: OrchestratorInput): PPGValidatedVitals {
  console.log('🔬 PPG Vitals Orchestrator: Starting validation pipeline...');
  
  // =======================================
  // STEP 1: Validate PPG SQI (HARD GATE)
  // =======================================
  const sqiResult = validatePPGSQI(input);
  
  if (!sqiResult.isValid) {
    console.warn('🚨 PPG SQI INVALID - All vitals blocked');
    
    return createNullResult(sqiResult, 'PPG signal quality insufficient');
  }
  
  // =======================================
  // STEP 2: Compute HR (requires SQI + motion + duration)
  // =======================================
  const motionState = classifyMotionState(input.motionIndex);
  
  const hrResult = computeValidatedHR({
    sqiResult,
    rrIntervalsMs: input.rrIntervalsMs || [],
    signalDurationSeconds: input.signalDurationSeconds,
    motionState,
  });
  
  // =======================================
  // STEP 3: Compute HRV (requires SQI + duration + RR quality)
  // =======================================
  const hrvResult = computeValidatedHRV({
    sqiResult,
    rrIntervalsMs: input.rrIntervalsMs || [],
    signalDurationSeconds: input.signalDurationSeconds,
  });
  
  // =======================================
  // STEP 4: Validate SpO2 (requires SQI)
  // =======================================
  const spo2Result = validateSpO2WithSQI(
    input.rawSpO2,
    input.spO2Confidence ?? 0,
    sqiResult.isValid
  );
  
  // =======================================
  // STEP 5: Hydration Gate (requires HR AND HRV AND SpO2)
  // =======================================
  const hydrationResult = evaluateHydrationGateStrict(
    hrResult,
    hrvResult,
    spo2Result
  );
  
  console.log('✅ PPG Vitals Orchestrator: Validation complete', {
    sqiValid: sqiResult.isValid,
    hrAvailable: hrResult.status === 'available',
    hrvAvailable: hrvResult.status === 'available',
    spo2Available: spo2Result.status === 'available',
    hydrationAvailable: hydrationResult.status === 'available',
  });
  
  return {
    hr: hrResult.value,
    hrv: hrvResult.rmssd,
    spo2: spo2Result.value,
    hydration: hydrationResult.value,
    sqiValid: sqiResult.isValid,
    validationDetails: sqiResult,
    hrResult,
    hrvResult,
    spo2Result,
    hydrationResult,
  };
}

/**
 * Validate SpO2 with SQI dependency
 */
function validateSpO2WithSQI(
  rawSpO2: number | undefined,
  confidence: number,
  sqiValid: boolean
): { value: number | null; status: 'available' | 'unavailable'; reason?: string; confidence: number } {
  
  // Gate 1: SQI must be valid
  if (!sqiValid) {
    return {
      value: null,
      status: 'unavailable',
      reason: 'SQI validation failed - SpO2 blocked',
      confidence: 0,
    };
  }
  
  // Gate 2: SpO2 must exist and be valid
  if (rawSpO2 === undefined || rawSpO2 === null || isNaN(rawSpO2)) {
    return {
      value: null,
      status: 'unavailable',
      reason: 'SpO2 value is missing',
      confidence: 0,
    };
  }
  
  // EMERGENCY STABILIZATION: SpO2 KILL SWITCH
  // IF SpO₂ < 90 OR SpO₂ == 85 OR SpO₂ == 0.85: SpO₂ = NULL
  // Flooring, normalization, or defaulting to 85 is strictly prohibited.
  const SPO2_MIN = 90;  // CHANGED from 88 to 90 per specification
  const SPO2_KILL_VALUES = [85, 0.85, 88, 0, 85.0];
  
  // Kill Switch: Prohibited artifact values FIRST
  if (SPO2_KILL_VALUES.includes(rawSpO2)) {
    console.warn(`🚨 SpO2 KILL SWITCH: ${rawSpO2}% is a prohibited artifact value`);
    return {
      value: null,
      status: 'unavailable',
      reason: `SpO2 ${rawSpO2}% is a prohibited artifact value - flooring/normalization forbidden`,
      confidence: 0,
    };
  }
  
  // Gate 3: SpO2 must be >= 90 and <= 100
  if (rawSpO2 < SPO2_MIN || rawSpO2 > 100) {
    console.warn(`🚨 SpO2 BLOCKED: ${rawSpO2}% outside valid range (${SPO2_MIN}-100)`);
    return {
      value: null,
      status: 'unavailable',
      reason: `SpO2 ${rawSpO2}% outside valid range (${SPO2_MIN}-100%)`,
      confidence: 0,
    };
  }
  
  // Gate 5: Confidence must be ≥ 0.8
  if (confidence < 0.8) {
    return {
      value: null,
      status: 'unavailable',
      reason: `SpO2 confidence ${(confidence * 100).toFixed(0)}% below 80% threshold`,
      confidence,
    };
  }
  
  // VALID
  return {
    value: Math.round(rawSpO2),
    status: 'available',
    confidence,
  };
}

/**
 * Strict hydration gate - requires ALL three vitals
 * IF HR == NULL OR HRV == NULL OR SpO2 == NULL: Hydration = NULL
 */
function evaluateHydrationGateStrict(
  hrResult: ValidatedHRResult,
  hrvResult: ValidatedHRVResult,
  spo2Result: { value: number | null; status: 'available' | 'unavailable'; reason?: string; confidence: number }
): { value: number | null; status: 'available' | 'unavailable'; reason?: string } {
  
  const hrValid = hrResult.status === 'available' && hrResult.value !== null;
  const hrvValid = hrvResult.status === 'available' && hrvResult.rmssd !== null;
  const spo2Valid = spo2Result.status === 'available' && spo2Result.value !== null;
  
  // STRICT GATE: ALL three must be valid
  if (!hrValid || !hrvValid || !spo2Valid) {
    const missing: string[] = [];
    if (!hrValid) missing.push('HR');
    if (!hrvValid) missing.push('HRV');
    if (!spo2Valid) missing.push('SpO2');
    
    console.warn(`⛔ Hydration BLOCKED: Missing ${missing.join(', ')}`);
    
    return {
      value: null,
      status: 'unavailable',
      reason: `Hydration requires valid HR, HRV, and SpO2 - missing: ${missing.join(', ')}`,
    };
  }
  
  // All gates passed - hydration can be computed downstream
  // Return null value here - actual calculation happens in pipeline
  return {
    value: null, // Will be calculated downstream with valid inputs
    status: 'available',
  };
}

/**
 * Create null result when SQI fails
 */
function createNullResult(sqiResult: PPGSQIResult, reason: string): PPGValidatedVitals {
  return {
    hr: null,
    hrv: null,
    spo2: null,
    hydration: null,
    sqiValid: false,
    validationDetails: sqiResult,
    hrResult: {
      value: null,
      status: 'unavailable',
      reason,
      computationMethod: 'none',
      rrCount: 0,
      confidence: 0,
    },
    hrvResult: {
      rmssd: null,
      status: 'unavailable',
      reason,
      intervalsUsed: 0,
      outliersRemoved: 0,
      confidence: 0,
    },
    spo2Result: {
      value: null,
      status: 'unavailable',
      reason,
      confidence: 0,
    },
    hydrationResult: {
      value: null,
      status: 'unavailable',
      reason: 'SQI invalid - all vitals blocked',
    },
  };
}

/**
 * Export for use in pipeline
 */
export { validatePPGSQI, classifyMotionState };
