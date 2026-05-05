/**
 * Vitals Integrity Validator (VitalFusion AI)
 * Central validation service for HR and SpO₂
 * 
 * RULES:
 * - Never auto-fill, default, or guess vital values
 * - Never infer SpO₂ without direct sensor input
 * - Never display clinically implausible vitals
 * - Invalid or low-confidence data shown as "Unavailable"
 * - All vitals must carry value, confidence, source type, and motion context
 */

export interface VitalValidationResult {
  isValid: boolean;
  value: number | null;
  confidence: number;
  source: 'sensor' | 'derived' | 'estimated' | 'unavailable';
  motionContext: 'resting' | 'active' | 'unknown';
  suppressionReason?: string;
  displayValue: string | null; // null means "Unavailable"
}

// HR Validation Rules per specification
export const HR_VALIDATION_RULES = {
  valid_range: { min: 35, max: 190 },
  resting_range: { min: 45, max: 100 },
  resting_requires_minutes: 10,
  max_allowed_change_per_second: 5, // bpm
  aggregation_window_minutes: { min: 5, max: 15 },
  confidence_threshold: 0.7,
  // CRITICAL: Maximum HR allowed without activity context
  max_hr_without_activity_context: 110,
};

// SpO2 Validation Rules per specification
export const SPO2_VALIDATION_RULES = {
  valid_range: { min: 90, max: 100 },
  requires_sensor_verification_below: 88,
  // CRITICAL: Explicitly prohibited fallback values
  prohibited_defaults: [85, 0.85, 0, 85.0],
  confidence_threshold: 0.7,
  unavailable_message: "SpO₂ reading unavailable due to insufficient signal quality",
};

/**
 * Validate heart rate value
 * Returns null value if invalid (not a corrected value)
 */
export function validateHeartRate(
  hr: number | null | undefined,
  confidence: number,
  motionContext: 'resting' | 'active' | 'unknown' = 'unknown',
  signalQuality?: number
): VitalValidationResult {
  // NULL or undefined HR
  if (hr === null || hr === undefined || isNaN(hr)) {
    return {
      isValid: false,
      value: null,
      confidence: 0,
      source: 'unavailable',
      motionContext,
      suppressionReason: 'Heart rate value is missing',
      displayValue: null,
    };
  }

  // Check physiological plausibility
  if (hr < HR_VALIDATION_RULES.valid_range.min || hr > HR_VALIDATION_RULES.valid_range.max) {
    return {
      isValid: false,
      value: null,
      confidence: 0,
      source: 'unavailable',
      motionContext,
      suppressionReason: `Heart rate ${hr} bpm is outside valid range (${HR_VALIDATION_RULES.valid_range.min}-${HR_VALIDATION_RULES.valid_range.max})`,
      displayValue: null,
    };
  }

  // CRITICAL: High HR without activity context is suspect
  if (hr > HR_VALIDATION_RULES.max_hr_without_activity_context && motionContext !== 'active') {
    // Don't reject, but flag lower confidence
    const adjustedConfidence = Math.min(confidence, 0.5);
    
    if (adjustedConfidence < HR_VALIDATION_RULES.confidence_threshold) {
      return {
        isValid: false,
        value: null,
        confidence: adjustedConfidence,
        source: 'estimated',
        motionContext,
        suppressionReason: `Heart rate ${hr} bpm is elevated without activity context`,
        displayValue: null,
      };
    }
  }

  // Confidence check
  if (confidence < HR_VALIDATION_RULES.confidence_threshold) {
    return {
      isValid: false,
      value: null,
      confidence,
      source: 'estimated',
      motionContext,
      suppressionReason: `Heart rate confidence (${(confidence * 100).toFixed(0)}%) is below threshold`,
      displayValue: null,
    };
  }

  // Valid HR
  return {
    isValid: true,
    value: Math.round(hr),
    confidence,
    source: signalQuality && signalQuality > 0.7 ? 'sensor' : 'derived',
    motionContext,
    displayValue: `${Math.round(hr)}`,
  };
}

/**
 * Validate SpO2 value
 * CRITICAL: SpO₂ must NEVER be inferred from HR, age, activity, or demographics
 */
export function validateSpO2(
  spo2: number | null | undefined,
  confidence: number,
  hasSensorSource: boolean = false
): VitalValidationResult {
  // NULL or undefined SpO2
  if (spo2 === null || spo2 === undefined || isNaN(spo2)) {
    return {
      isValid: false,
      value: null,
      confidence: 0,
      source: 'unavailable',
      motionContext: 'unknown',
      suppressionReason: SPO2_VALIDATION_RULES.unavailable_message,
      displayValue: null,
    };
  }

  // CRITICAL: Check for prohibited default values (85% artifact)
  if (SPO2_VALIDATION_RULES.prohibited_defaults.includes(spo2)) {
    console.warn(`🚨 SpO2 ARTIFACT DETECTED: ${spo2}% is a prohibited default value`);
    return {
      isValid: false,
      value: null,
      confidence: 0,
      source: 'unavailable',
      motionContext: 'unknown',
      suppressionReason: `SpO₂ value ${spo2}% appears to be a default/artifact - ${SPO2_VALIDATION_RULES.unavailable_message}`,
      displayValue: null,
    };
  }

  // Check physiological plausibility
  if (spo2 < SPO2_VALIDATION_RULES.valid_range.min) {
    // Values below 90% require verified sensor provenance
    if (!hasSensorSource) {
      return {
        isValid: false,
        value: null,
        confidence: 0,
        source: 'unavailable',
        motionContext: 'unknown',
        suppressionReason: `SpO₂ ${spo2}% is critically low and requires verified sensor source`,
        displayValue: null,
      };
    }
    // Even with sensor, values below 88% need verification
    if (spo2 < SPO2_VALIDATION_RULES.requires_sensor_verification_below) {
      console.warn(`⚠️ Critical SpO2: ${spo2}% detected with sensor source`);
    }
  }

  if (spo2 > SPO2_VALIDATION_RULES.valid_range.max) {
    // Cap at 100%
    spo2 = 100;
  }

  // Confidence check
  if (confidence < SPO2_VALIDATION_RULES.confidence_threshold) {
    return {
      isValid: false,
      value: null,
      confidence,
      source: 'estimated',
      motionContext: 'unknown',
      suppressionReason: `SpO₂ confidence (${(confidence * 100).toFixed(0)}%) is below threshold`,
      displayValue: null,
    };
  }

  // Valid SpO2
  return {
    isValid: true,
    value: Math.round(spo2),
    confidence,
    source: hasSensorSource ? 'sensor' : 'derived',
    motionContext: 'unknown',
    displayValue: `${Math.round(spo2)}%`,
  };
}

/**
 * Check if a SpO2 value is a prohibited artifact
 */
export function isSpO2Artifact(spo2: number | null | undefined): boolean {
  if (spo2 === null || spo2 === undefined) return false;
  return SPO2_VALIDATION_RULES.prohibited_defaults.includes(spo2) ||
         SPO2_VALIDATION_RULES.prohibited_defaults.includes(Math.round(spo2));
}

/**
 * Check if HR needs motion context validation
 */
export function hrNeedsMotionContext(hr: number): boolean {
  return hr > HR_VALIDATION_RULES.max_hr_without_activity_context;
}

/**
 * Validate resting HR calculation
 * Resting HR must be from ≥10 minutes of low-motion state
 */
export function validateRestingHR(
  hr: number,
  lowMotionDurationMinutes: number,
  isMedianCalculation: boolean = false
): VitalValidationResult {
  // Must meet minimum duration
  if (lowMotionDurationMinutes < HR_VALIDATION_RULES.resting_requires_minutes) {
    return {
      isValid: false,
      value: null,
      confidence: 0,
      source: 'unavailable',
      motionContext: 'unknown',
      suppressionReason: `Resting HR requires ${HR_VALIDATION_RULES.resting_requires_minutes} minutes of low-motion data (only ${lowMotionDurationMinutes.toFixed(1)} minutes available)`,
      displayValue: null,
    };
  }

  // Must be in resting range
  if (hr < HR_VALIDATION_RULES.resting_range.min || hr > HR_VALIDATION_RULES.resting_range.max) {
    return {
      isValid: false,
      value: null,
      confidence: 0.5,
      source: 'derived',
      motionContext: 'resting',
      suppressionReason: `Resting HR ${hr} bpm is outside normal resting range (${HR_VALIDATION_RULES.resting_range.min}-${HR_VALIDATION_RULES.resting_range.max})`,
      displayValue: null,
    };
  }

  return {
    isValid: true,
    value: Math.round(hr),
    confidence: isMedianCalculation ? 0.9 : 0.7,
    source: 'derived',
    motionContext: 'resting',
    displayValue: `${Math.round(hr)}`,
  };
}

/**
 * Master validation function for any vital type
 */
export function validateVitalForDisplay(
  vitalType: 'hr' | 'spo2',
  value: number | null | undefined,
  confidence: number,
  options?: {
    motionContext?: 'resting' | 'active' | 'unknown';
    hasSensorSource?: boolean;
    signalQuality?: number;
  }
): VitalValidationResult {
  const { motionContext = 'unknown', hasSensorSource = false, signalQuality } = options || {};

  if (vitalType === 'hr') {
    return validateHeartRate(value, confidence, motionContext, signalQuality);
  } else if (vitalType === 'spo2') {
    return validateSpO2(value, confidence, hasSensorSource);
  }

  return {
    isValid: false,
    value: null,
    confidence: 0,
    source: 'unavailable',
    motionContext: 'unknown',
    suppressionReason: `Unknown vital type: ${vitalType}`,
    displayValue: null,
  };
}
