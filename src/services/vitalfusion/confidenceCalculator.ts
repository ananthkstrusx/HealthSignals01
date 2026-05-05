/**
 * Centralized Confidence Calculation Module
 * Single source of truth for calculating dynamic confidence scores
 * Replaces all hardcoded confidence values throughout VitalFusion
 */

export type SignalQuality = 'good' | 'medium' | 'poor';
export type MeasurementType = 'direct' | 'derived' | 'estimated' | 'inferred' | 'not_measurable';

export interface ConfidenceInput {
  signalQuality: SignalQuality;
  guardrailTriggered: boolean;
  isCalibrated: boolean;
  measurementType: MeasurementType;
  valueIsValid?: boolean; // If false, returns minimum confidence
}

export interface PerMetricConfidence {
  heartRate: number;
  bloodPressure: number;
  spO2: number;
  hrv: number;
  respiratoryRate: number;
  temperature: number;
  hemoglobin: number;
  hbA1c: number;
  glucose: number;
  cholesterol: number;
  bilirubin: number;
  sodium: number;
  potassium: number;
  calcium: number;
  magnesium: number;
  chloride: number;
  creatinine: number;
  urea: number;
  crp: number;
}

// Physiological bounds for validation
// Temperature bounds in Celsius (typical body temp range 35-42°C)
const PHYSIOLOGICAL_BOUNDS: Record<string, { min: number; max: number }> = {
  heartRate: { min: 40, max: 200 },
  hrv: { min: 5, max: 200 },
  respiratoryRate: { min: 8, max: 35 },
  systolic: { min: 70, max: 220 },
  diastolic: { min: 40, max: 140 },
  spO2: { min: 70, max: 100 },
  temperature: { min: 34, max: 42 }, // Celsius range (normal body temp ~36.5-37.5°C)
  hemoglobin: { min: 7, max: 20 },
  hbA1c: { min: 3.5, max: 14 },
  glucose: { min: 50, max: 400 },
  cholesterol: { min: 90, max: 400 },
  bilirubin: { min: 0.1, max: 5 },
  sodium: { min: 125, max: 155 },
  potassium: { min: 2.5, max: 7 },
  calcium: { min: 7, max: 12 },
  magnesium: { min: 1, max: 3.5 },
  chloride: { min: 90, max: 115 },
  creatinine: { min: 0.5, max: 5 },
  urea: { min: 5, max: 50 },
  crp: { min: 0, max: 50 },
};

/**
 * Check if a value is physiologically valid
 */
export function isValidVital(key: string, value: number | null | undefined): { valid: boolean; reason?: string } {
  if (value === null || value === undefined || isNaN(value)) {
    return { valid: false, reason: 'No valid reading obtained' };
  }
  
  if (value === 0) {
    return { valid: false, reason: 'No valid reading obtained' };
  }
  
  // Special handling for temperature: auto-detect Fahrenheit vs Celsius
  // If value > 50, it's likely Fahrenheit; normalize to Celsius for validation
  if (key === 'temperature') {
    const normalizedValue = value > 50 ? (value - 32) * 5 / 9 : value;
    const bounds = PHYSIOLOGICAL_BOUNDS[key]; // 34-42°C
    if (bounds && (normalizedValue < bounds.min || normalizedValue > bounds.max)) {
      return { 
        valid: false, 
        reason: `Temperature ${value.toFixed(1)} (${normalizedValue.toFixed(1)}°C) outside physiological range (${bounds.min}-${bounds.max}°C)` 
      };
    }
    return { valid: true };
  }
  
  const bounds = PHYSIOLOGICAL_BOUNDS[key];
  if (bounds && (value < bounds.min || value > bounds.max)) {
    return { valid: false, reason: `Value ${value} outside physiological range (${bounds.min}-${bounds.max})` };
  }
  
  return { valid: true };
}

/**
 * Calculate confidence score based on multiple factors
 * Returns a value between 0.0 and 0.90 (never above 90% per clinical spec)
 */
export function calculateConfidence(input: ConfidenceInput): number {
  // If value is invalid, return minimum confidence
  if (input.valueIsValid === false) {
    return 0.10;
  }
  
  // If guardrail was triggered, signal was bad - very low confidence
  if (input.guardrailTriggered) {
    return 0.15;
  }
  
  // Base confidence from signal quality
  let baseConfidence: number;
  switch (input.signalQuality) {
    case 'good':
      baseConfidence = 0.85;
      break;
    case 'medium':
      baseConfidence = 0.65;
      break;
    case 'poor':
    default:
      baseConfidence = 0.40;
  }
  
  // Calibration bonus (max +10%)
  if (input.isCalibrated) {
    baseConfidence = Math.min(0.90, baseConfidence + 0.10);
  }
  
  // Measurement type penalty
  switch (input.measurementType) {
    case 'direct':
      // No penalty for direct measurements
      break;
    case 'derived':
      baseConfidence *= 0.85;
      break;
    case 'estimated':
      baseConfidence *= 0.70;
      break;
    case 'inferred':
      // Inferred from other vitals (e.g., temperature from HR/HRV/RR) - 60% penalty
      baseConfidence *= 0.60;
      break;
    case 'not_measurable':
      baseConfidence = 0.50; // Fixed moderate confidence for non-measurable
      break;
  }
  
  // Cap at 90% - never show high certainty for AI estimates
  return Math.round(Math.min(0.90, baseConfidence) * 100) / 100;
}

/**
 * Calculate all per-metric confidence scores at once
 */
export function calculateAllConfidences(
  signalQuality: SignalQuality,
  guardrailsTriggered: Record<string, boolean>,
  isCalibrated: boolean = false,
  values?: Record<string, number | null>
): PerMetricConfidence {
  const getConf = (
    key: string, 
    measurementType: MeasurementType,
    guardrailKey?: string
  ): number => {
    const value = values?.[key];
    const validation = value !== undefined ? isValidVital(key, value) : { valid: true };
    
    return calculateConfidence({
      signalQuality,
      guardrailTriggered: guardrailsTriggered[guardrailKey || key] || false,
      isCalibrated,
      measurementType,
      valueIsValid: validation.valid,
    });
  };

  return {
    // Vitals
    heartRate: getConf('heartRate', 'direct'),
    bloodPressure: getConf('systolic', 'derived', 'systolic'),
    spO2: getConf('spO2', 'derived'),
    hrv: getConf('hrv', 'direct'),
    respiratoryRate: getConf('respiratoryRate', 'derived'),
    temperature: getConf('temperature', 'inferred'), // Inferred from HR/HRV/RR, not directly measured
    
    // Metabolic biomarkers
    hemoglobin: getConf('hemoglobin', 'derived'),
    hbA1c: getConf('hbA1c', 'estimated'),
    glucose: getConf('glucose', 'estimated'),
    cholesterol: getConf('cholesterol', 'estimated'),
    bilirubin: getConf('bilirubin', 'derived'),
    
    // Electrolytes - all estimated, lower base confidence
    sodium: getConf('sodium', 'estimated'),
    potassium: getConf('potassium', 'estimated'),
    calcium: getConf('calcium', 'estimated'),
    magnesium: getConf('magnesium', 'estimated'),
    chloride: getConf('chloride', 'estimated'),
    
    // Renal - estimated
    creatinine: getConf('creatinine', 'estimated'),
    urea: getConf('urea', 'estimated'),
    
    // Inflammation - estimated
    crp: getConf('crp', 'estimated'),
  };
}

/**
 * Get default moderate confidence when no signal quality data is available
 */
export function getDefaultConfidence(measurementType: MeasurementType): number {
  switch (measurementType) {
    case 'direct':
      return 0.60;
    case 'derived':
      return 0.50;
    case 'estimated':
      return 0.40;
    case 'inferred':
      return 0.35; // Lower default for inferred values
    case 'not_measurable':
      return 0.50;
    default:
      return 0.50;
  }
}

/**
 * Map signal quality string to SignalQuality type
 */
export function parseSignalQuality(quality: string | undefined | null): SignalQuality {
  if (!quality) return 'medium';
  const lower = quality.toLowerCase();
  if (lower === 'good' || lower === 'high' || lower === 'excellent') return 'good';
  if (lower === 'poor' || lower === 'low' || lower === 'bad') return 'poor';
  return 'medium';
}
