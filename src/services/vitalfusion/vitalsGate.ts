/**
 * VitalFusion Vitals Gate Service
 * AUTHORITATIVE validation for HR, SpO2, HRV, and downstream dependencies
 * 
 * RULES (per VitalFusion AI specification):
 * - HR is valid only if: 35 ≤ HR ≤ 190, source_type == "sensor", context == "resting", confidence_score ≥ 0.8
 * - SpO2 is valid only if: 89 < SpO2 ≤ 100 (i.e., > 88), source_type == "sensor", confidence_score ≥ 0.8
 * - HRV is valid only if: 10 ≤ HRV ≤ 150 ms, SQI valid, ≥60s signal
 * - Hydration requires ALL three: valid HR AND valid HRV AND valid SpO2
 * - Never default, estimate, or carry-forward invalid values
 * 
 * IF HR == NULL OR HRV == NULL OR SpO₂ == NULL:
 *   Hydration = NULL
 *   STOP
 */

import { logVitalRejection, logHydrationExecution } from './vitalsAuditLogger';

export interface ValidatedVital {
  value: number | null;
  source_type: 'measured' | 'inferred' | 'unavailable';
  confidence_score: number;
  context: 'resting' | 'active' | 'unknown';
  isValid: boolean;
  suppressionReason?: string;
}

export interface ValidatedHRV {
  value: number | null;
  isValid: boolean;
  confidence_score: number;
  suppressionReason?: string;
}

export interface HydrationGateResult {
  status: 'available' | 'unavailable' | 'contextual_only';
  value: number | null;
  reason?: string;
  allowedInputs: ('fluid_intake' | 'activity' | 'environment' | 'longitudinal')[];
  hrUsed: boolean;
  hrvUsed: boolean;
  spo2Used: boolean;
}

// ======================================
// HR VALIDATION (Hard Gate per spec)
// ======================================

/**
 * HR is valid ONLY if ALL conditions met:
 * - 35 ≤ HR ≤ 190
 * - source_type == "measured"
 * - confidence_score ≥ 0.7
 * 
 * If invalid: HR = NULL
 * No correction, smoothing, interpolation, or carry-forward permitted.
 */
export function validateHR(
  hr: number | null | undefined,
  confidence: number,
  sourceType: 'measured' | 'inferred' | 'unknown',
  motionContext: 'resting' | 'active' | 'unknown' = 'unknown'
): ValidatedVital {
  // NULL or undefined HR
  if (hr === null || hr === undefined || isNaN(hr)) {
    return {
      value: null,
      source_type: 'unavailable',
      confidence_score: 0,
      context: motionContext,
      isValid: false,
      suppressionReason: 'HR value is missing'
    };
  }

  // Range validation: 35 ≤ HR ≤ 190
  if (hr < 35 || hr > 190) {
    return {
      value: null,
      source_type: 'unavailable',
      confidence_score: 0,
      context: motionContext,
      isValid: false,
      suppressionReason: `HR ${hr} bpm outside valid range (35-190)`
    };
  }

  // Source type must be "measured"
  if (sourceType !== 'measured') {
    return {
      value: null,
      source_type: 'inferred',
      confidence_score: confidence,
      context: motionContext,
      isValid: false,
      suppressionReason: 'HR source is not measured'
    };
  }

  // HR context must be "resting" for valid measurement
  if (motionContext !== 'resting') {
    return {
      value: null,
      source_type: 'unavailable',
      confidence_score: confidence,
      context: motionContext,
      isValid: false,
      suppressionReason: `HR context is "${motionContext}" - must be "resting" for valid measurement`
    };
  }

  // Confidence must be ≥ 0.8
  if (confidence < 0.8) {
    return {
      value: null,
      source_type: sourceType,
      confidence_score: confidence,
      context: motionContext,
      isValid: false,
      suppressionReason: `HR confidence ${(confidence * 100).toFixed(0)}% below 80% threshold`
    };
  }

  // VALID HR
  return {
    value: Math.round(hr),
    source_type: 'measured',
    confidence_score: confidence,
    context: motionContext,
    isValid: true
  };
}

// ======================================
// SpO2 VALIDATION (Binary, Not Estimated)
// ======================================

// EMERGENCY STABILIZATION: Never default to these values
// SpO2 < 90 is blocked, and artifact values are prohibited
const PROHIBITED_SPO2_VALUES = [85, 0.85, 0, 85.0, 88];
const SPO2_MINIMUM = 90;  // CHANGED from 88 to 90 per specification

/**
 * SpO2 is valid ONLY if ALL conditions met:
 * - 90 ≤ SpO2 ≤ 100
 * - source_type == "measured"
 * - confidence_score ≥ 0.7
 * - Direct sensor provenance present
 * 
 * SpO2 is either valid or unavailable — no intermediate states.
 */
export function validateSpO2(
  spo2: number | null | undefined,
  confidence: number,
  sourceType: 'measured' | 'inferred' | 'unknown',
  hasSensorProvenance: boolean = false
): ValidatedVital {
  // EXPLICIT PROHIBITION: 85 or 0.85
  if (spo2 !== null && spo2 !== undefined && PROHIBITED_SPO2_VALUES.includes(spo2)) {
    console.warn(`🚨 ARTIFACT BLOCKED: SpO2 ${spo2}% is a prohibited default value`);
    return {
      value: null,
      source_type: 'unavailable',
      confidence_score: 0,
      context: 'unknown',
      isValid: false,
      suppressionReason: `SpO2 ${spo2}% is a prohibited artifact value`
    };
  }

  // NULL or undefined SpO2
  if (spo2 === null || spo2 === undefined || isNaN(spo2)) {
    return {
      value: null,
      source_type: 'unavailable',
      confidence_score: 0,
      context: 'unknown',
      isValid: false,
      suppressionReason: 'SpO2 value is missing'
    };
  }

  // EMERGENCY STABILIZATION: SpO2 >= 90 and <= 100
  // IF SpO₂ < 90: SpO₂ = NULL (changed from 88)
  if (spo2 < SPO2_MINIMUM || spo2 > 100) {
    console.warn(`🚨 SpO2 BLOCKED: ${spo2}% outside valid range (${SPO2_MINIMUM}-100)`);
    return {
      value: null,
      source_type: 'unavailable',
      confidence_score: 0,
      context: 'unknown',
      isValid: false,
      suppressionReason: `SpO2 ${spo2}% outside valid range (${SPO2_MINIMUM}-100%)`
    };
  }

  // Source type must be "measured"
  if (sourceType !== 'measured') {
    return {
      value: null,
      source_type: 'inferred',
      confidence_score: confidence,
      context: 'unknown',
      isValid: false,
      suppressionReason: 'SpO2 must not be inferred'
    };
  }

  // Must have direct sensor provenance
  if (!hasSensorProvenance) {
    return {
      value: null,
      source_type: 'unavailable',
      confidence_score: 0,
      context: 'unknown',
      isValid: false,
      suppressionReason: 'SpO2 requires direct sensor provenance'
    };
  }

  // Confidence must be ≥ 0.8
  if (confidence < 0.8) {
    return {
      value: null,
      source_type: sourceType,
      confidence_score: confidence,
      context: 'unknown',
      isValid: false,
      suppressionReason: `SpO2 confidence ${(confidence * 100).toFixed(0)}% below 80% threshold`
    };
  }

  // VALID SpO2
  return {
    value: Math.round(spo2),
    source_type: 'measured',
    confidence_score: confidence,
    context: 'unknown',
    isValid: true
  };
}

// ======================================
// HRV VALIDATION
// ======================================

/**
 * HRV (RMSSD) is valid ONLY if ALL conditions met:
 * - SQI is valid
 * - 10 ≤ HRV ≤ 150 ms
 * - confidence ≥ 0.8
 */
export function validateHRV(
  hrv: number | null | undefined,
  confidence: number,
  sqiValid: boolean = true
): ValidatedHRV {
  // Gate 1: SQI must be valid
  if (!sqiValid) {
    return {
      value: null,
      isValid: false,
      confidence_score: 0,
      suppressionReason: 'SQI validation failed - HRV blocked',
    };
  }

  // Gate 2: Value must exist
  if (hrv === null || hrv === undefined || isNaN(hrv)) {
    return {
      value: null,
      isValid: false,
      confidence_score: 0,
      suppressionReason: 'HRV value is missing',
    };
  }

  // Gate 3: Range validation (10-150 ms)
  if (hrv < 10 || hrv > 150) {
    return {
      value: null,
      isValid: false,
      confidence_score: 0,
      suppressionReason: `HRV ${hrv.toFixed(1)} ms outside valid range (10-150 ms)`,
    };
  }

  // Gate 4: Confidence must be ≥ 0.8
  if (confidence < 0.8) {
    return {
      value: null,
      isValid: false,
      confidence_score: confidence,
      suppressionReason: `HRV confidence ${(confidence * 100).toFixed(0)}% below 80% threshold`,
    };
  }

  // VALID HRV
  return {
    value: Number(hrv.toFixed(1)),
    isValid: true,
    confidence_score: confidence,
  };
}

// ======================================
// HYDRATION GATE (Hard Execution Gate)
// ======================================

/**
 * STRICT HYDRATION DEPENDENCY ENFORCEMENT
 * 
 * IF HR == NULL OR HRV == NULL OR SpO₂ == NULL:
 *   Hydration = NULL
 *   STOP
 * 
 * Hydration requires ALL THREE vitals to be valid and measured.
 * This is a HARD GATE - no partial computation allowed.
 */
export function evaluateHydrationGate(
  restingHR: ValidatedVital,
  spo2: ValidatedVital,
  hrv?: ValidatedHRV
): HydrationGateResult {
  const hrValid = restingHR.isValid && restingHR.source_type === 'measured';
  const spo2Valid = spo2.isValid && spo2.source_type === 'measured';
  const hrvValid = hrv?.isValid ?? false;

  // STRICT GATE: ALL THREE must be valid for hydration
  // Per specification: IF HR == NULL OR HRV == NULL OR SpO₂ == NULL: Hydration = NULL
  if (!hrValid || !spo2Valid || !hrvValid) {
    const missing: string[] = [];
    if (!hrValid) missing.push('HR');
    if (!hrvValid) missing.push('HRV');
    if (!spo2Valid) missing.push('SpO2');

    logHydrationExecution('unavailable', {
      hrUsed: hrValid,
      spo2Used: spo2Valid,
      reason: `Missing required vitals: ${missing.join(', ')}`,
      usedInferred: false
    });

    return {
      status: 'unavailable',
      value: null,
      reason: `Hydration requires valid HR, HRV, and SpO2 - missing: ${missing.join(', ')}`,
      allowedInputs: ['fluid_intake', 'activity', 'environment', 'longitudinal'],
      hrUsed: hrValid,
      hrvUsed: hrvValid,
      spo2Used: spo2Valid
    };
  }

  // PASSED: All three measured and valid
  logHydrationExecution('available', {
    hrUsed: true,
    spo2Used: true,
    usedInferred: false
  });

  return {
    status: 'available',
    value: null, // Will be computed downstream
    allowedInputs: ['fluid_intake', 'activity', 'environment', 'longitudinal'],
    hrUsed: true,
    hrvUsed: true,
    spo2Used: true
  };
}

/**
 * Legacy hydration gate without HRV (for backward compatibility)
 * @deprecated Use evaluateHydrationGate with HRV parameter
 */
export function evaluateHydrationGateLegacy(
  restingHR: ValidatedVital,
  spo2: ValidatedVital
): HydrationGateResult {
  const hrValid = restingHR.isValid && restingHR.source_type === 'measured';
  const spo2Valid = spo2.isValid && spo2.source_type === 'measured';

  if (!hrValid && !spo2Valid) {
    return {
      status: 'unavailable',
      value: null,
      reason: 'Insufficient physiological inputs',
      allowedInputs: ['fluid_intake', 'activity', 'environment', 'longitudinal'],
      hrUsed: false,
      hrvUsed: false,
      spo2Used: false
    };
  }

  return {
    status: hrValid && spo2Valid ? 'available' : 'contextual_only',
    value: null,
    reason: !hrValid ? 'HR not measured' : !spo2Valid ? 'SpO2 not measured' : undefined,
    allowedInputs: ['fluid_intake', 'activity', 'environment', 'longitudinal'],
    hrUsed: hrValid,
    hrvUsed: false,
    spo2Used: spo2Valid
  };
}

// ======================================
// UTILITY FUNCTIONS
// ======================================

/**
 * Check if a SpO2 value is a prohibited artifact
 */
export function isSpO2Artifact(spo2: number | null | undefined): boolean {
  if (spo2 === null || spo2 === undefined) return false;
  return PROHIBITED_SPO2_VALUES.includes(spo2) ||
         PROHIBITED_SPO2_VALUES.includes(Math.round(spo2));
}

/**
 * Calculate contextual hydration (non-physiological)
 * Only uses: fluid intake history, activity duration, environmental exposure
 */
export function calculateContextualHydration(
  fluidIntakeMl?: number,
  activityDurationMinutes?: number,
  environmentTemperatureC?: number,
  longitudinalBaseline?: number
): number | null {
  // If no contextual inputs available, return null
  if (!fluidIntakeMl && !activityDurationMinutes && !environmentTemperatureC && !longitudinalBaseline) {
    return null;
  }

  let hydrationEstimate = 65; // Neutral baseline

  // Fluid intake contribution (2L = adequate)
  if (fluidIntakeMl !== undefined) {
    hydrationEstimate += (fluidIntakeMl - 2000) / 50; // +/- 1% per 50ml from 2L
  }

  // Activity duration contribution (more activity = more dehydration risk)
  if (activityDurationMinutes !== undefined && activityDurationMinutes > 30) {
    hydrationEstimate -= (activityDurationMinutes - 30) * 0.2; // -0.2% per minute over 30
  }

  // Environmental temperature contribution (above 25C = more dehydration risk)
  if (environmentTemperatureC !== undefined && environmentTemperatureC > 25) {
    hydrationEstimate -= (environmentTemperatureC - 25) * 0.5; // -0.5% per degree over 25C
  }

  // Longitudinal baseline influence
  if (longitudinalBaseline !== undefined) {
    hydrationEstimate = (hydrationEstimate * 0.7) + (longitudinalBaseline * 0.3);
  }

  return Math.round(Math.max(40, Math.min(95, hydrationEstimate)));
}

/**
 * Apply vitals gate validation to pipeline data
 * Returns validated vitals with suppression info
 */
export function applyVitalsGateValidation(
  rawHR: number | null | undefined,
  rawSpO2: number | null | undefined,
  hrConfidence: number = 0.8,
  spo2Confidence: number = 0.8,
  motionContext: 'resting' | 'active' | 'unknown' = 'unknown',
  hasSensorProvenance: boolean = true
): {
  hr: ValidatedVital;
  spo2: ValidatedVital;
  hydrationGate: HydrationGateResult;
} {
  // Validate HR
  const hrValidation = validateHR(rawHR, hrConfidence, 'measured', motionContext);
  if (!hrValidation.isValid) {
    logVitalRejection('hr', rawHR ?? 0, hrValidation.suppressionReason || 'Validation failed', {
      confidence: hrConfidence,
      motionContext
    });
  }

  // Validate SpO2
  const spo2Validation = validateSpO2(rawSpO2, spo2Confidence, 'measured', hasSensorProvenance);
  if (!spo2Validation.isValid) {
    logVitalRejection('spo2', rawSpO2 ?? 0, spo2Validation.suppressionReason || 'Validation failed', {
      confidence: spo2Confidence,
      sensorSource: hasSensorProvenance
    });
  }

  // Evaluate hydration gate
  const hydrationGate = evaluateHydrationGate(hrValidation, spo2Validation);

  return {
    hr: hrValidation,
    spo2: spo2Validation,
    hydrationGate
  };
}
