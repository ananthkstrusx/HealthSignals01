/**
 * Biomarker Guardrails
 * Enforces physiological bounds and prevents impossible values
 * 
 * TRUTH-ONLY MODE: When enabled, returns UNDEFINED for out-of-bounds
 * values instead of clamping them. This ensures no estimation or correction.
 */

// TRUTH-ONLY MODE FLAG - Default ON per specification
let truthOnlyModeEnabled = true;

/**
 * Enable or disable Truth-Only Mode for guardrails
 * When enabled: Out-of-bounds values become UNDEFINED, not clamped
 */
export function setTruthOnlyModeForGuardrails(enabled: boolean): void {
  truthOnlyModeEnabled = enabled;
  if (enabled) {
    console.log('🔒 TRUTH-ONLY MODE: Guardrails will return UNDEFINED for invalid values');
  } else {
    console.log('⚠️ LEGACY MODE: Guardrails will clamp invalid values');
  }
}

export function isTruthOnlyModeEnabledForGuardrails(): boolean {
  return truthOnlyModeEnabled;
}

export interface GuardrailRule {
  biomarker: string;
  min: number;
  max?: number;
  unit: string;
}

export interface GuardrailResult {
  value: number | null;
  corrected: boolean;
  originalValue?: number;
  reason?: string;
  isUndefined?: boolean;
}

// Physiological bounds (Note: Bilirubin and CRP removed per governance requirements)
const GUARDRAIL_RULES: GuardrailRule[] = [
  { biomarker: 'hba1c', min: 3.5, max: 14.0, unit: '%' },
  { biomarker: 'glucose', min: 50, max: 400, unit: 'mg/dL' },
  { biomarker: 'cholesterol', min: 90, max: 400, unit: 'mg/dL' },
  { biomarker: 'hemoglobin', min: 7.0, max: 20.0, unit: 'g/dL' },
  { biomarker: 'hematocrit', min: 20, max: 60, unit: '%' },
  { biomarker: 'ldl_cholesterol', min: 40, max: 300, unit: 'mg/dL' },
  { biomarker: 'hdl_cholesterol', min: 20, max: 100, unit: 'mg/dL' },
  { biomarker: 'triglycerides', min: 50, max: 500, unit: 'mg/dL' },
  { biomarker: 'creatinine', min: 0.5, max: 5.0, unit: 'mg/dL' },
  { biomarker: 'urea', min: 5, max: 100, unit: 'mg/dL' },
  { biomarker: 'sodium', min: 125, max: 155, unit: 'mmol/L' },
  { biomarker: 'potassium', min: 2.5, max: 7.0, unit: 'mmol/L' },
  { biomarker: 'calcium', min: 7, max: 12, unit: 'mg/dL' },
  { biomarker: 'magnesium', min: 1.2, max: 3.0, unit: 'mg/dL' },
  { biomarker: 'heart_rate', min: 40, max: 200, unit: 'bpm' },
  { biomarker: 'blood_pressure_systolic', min: 70, max: 280, unit: 'mmHg' },
  { biomarker: 'blood_pressure_diastolic', min: 40, max: 160, unit: 'mmHg' },
  { biomarker: 'respiratory_rate', min: 8, max: 40, unit: 'bpm' },
  { biomarker: 'spo2', min: 70, max: 100, unit: '%' },
];

/**
 * Apply guardrails to biomarker value
 * 
 * TRUTH-ONLY MODE: Returns UNDEFINED for out-of-bounds values instead of clamping
 */
export const applyGuardrails = (biomarker: string, value: number | null): GuardrailResult => {
  // Handle null input
  if (value === null || value === undefined || isNaN(value)) {
    return { value: null, corrected: false, isUndefined: true, reason: 'Value is null or undefined' };
  }

  const rule = GUARDRAIL_RULES.find(r => r.biomarker.toLowerCase() === biomarker.toLowerCase());

  if (!rule) {
    // No rule defined, return as-is
    return { value, corrected: false, isUndefined: false };
  }

  // TRUTH-ONLY MODE: Return UNDEFINED for invalid values, don't clamp
  if (truthOnlyModeEnabled) {
    if (value < rule.min) {
      const reason = `Value ${value.toFixed(2)} below minimum ${rule.min} ${rule.unit} - measurement not valid`;
      console.warn(`⛔ TRUTH-ONLY: ${biomarker} - ${reason}`);
      return {
        value: null,
        corrected: false,
        isUndefined: true,
        originalValue: value,
        reason,
      };
    }

    if (rule.max && value > rule.max) {
      const reason = `Value ${value.toFixed(2)} above maximum ${rule.max} ${rule.unit} - measurement not valid`;
      console.warn(`⛔ TRUTH-ONLY: ${biomarker} - ${reason}`);
      return {
        value: null,
        corrected: false,
        isUndefined: true,
        originalValue: value,
        reason,
      };
    }

    // Value is within bounds
    return { value, corrected: false, isUndefined: false };
  }

  // Legacy mode: Clamp values (disabled by default)
  let correctedValue = value;
  let corrected = false;
  let reason: string | undefined;

  // Check minimum
  if (value < rule.min) {
    correctedValue = rule.min;
    corrected = true;
    reason = `Value ${value.toFixed(2)} below minimum ${rule.min} ${rule.unit}`;
  }

  // Check maximum
  if (rule.max && value > rule.max) {
    correctedValue = rule.max;
    corrected = true;
    reason = `Value ${value.toFixed(2)} above maximum ${rule.max} ${rule.unit}`;
  }

  if (corrected) {
    console.warn(`⚠️ Guardrail applied: ${biomarker} - ${reason}`);
  }

  return {
    value: correctedValue,
    corrected,
    originalValue: corrected ? value : undefined,
    reason,
    isUndefined: false,
  };
};

/**
 * Apply guardrails to multiple biomarkers
 */
export const applyBatchGuardrails = (
  biomarkers: Record<string, number | null>
): Record<string, GuardrailResult> => {
  const results: Record<string, GuardrailResult> = {};

  for (const [biomarker, value] of Object.entries(biomarkers)) {
    results[biomarker] = applyGuardrails(biomarker, value);
  }

  return results;
};

/**
 * Get all guardrail rules
 */
export const getAllGuardrailRules = (): GuardrailRule[] => {
  return [...GUARDRAIL_RULES];
};

/**
 * Add or update guardrail rule (for super user configuration)
 */
export const updateGuardrailRule = (rule: GuardrailRule): void => {
  const index = GUARDRAIL_RULES.findIndex(
    r => r.biomarker.toLowerCase() === rule.biomarker.toLowerCase()
  );

  if (index >= 0) {
    GUARDRAIL_RULES[index] = rule;
  } else {
    GUARDRAIL_RULES.push(rule);
  }
};
