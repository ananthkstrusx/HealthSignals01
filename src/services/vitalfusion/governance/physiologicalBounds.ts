/**
 * Physiological Bounds Registry
 * 
 * Hard physiological bounds with NO soft clipping.
 * If any value exceeds domain bounds:
 *   value = NULL
 *   quality_flag = "out_of_bounds"
 *   STOP
 * 
 * Values must NEVER be normalized, floored, or smoothed into valid ranges.
 * 
 * @version 1.0.0
 */

import { DomainType, PhysiologicalOutput, QualityFlag, TimeWindow, createNullOutput } from './universalContract';

// ============================================================================
// BOUND DEFINITIONS
// ============================================================================

export interface ParameterBound {
  min: number;
  max: number;
  unit: string;
  criticalLow?: number;   // Below this is life-threatening
  criticalHigh?: number;  // Above this is life-threatening
}

/**
 * HARD PHYSIOLOGICAL BOUNDS
 * 
 * These are absolute limits. Values outside = NULL, not normalized.
 * Based on physiological literature and clinical guidelines.
 */
export const PHYSIOLOGICAL_BOUNDS = {
  vitals: {
    hr: { min: 35, max: 190, unit: 'bpm', criticalLow: 40, criticalHigh: 180 },
    // EMERGENCY STABILIZATION: HRV >= 150 is blocked (values like 200ms are artifacts)
    hrv_rmssd: { min: 10, max: 149, unit: 'ms' },
    rr: { min: 8, max: 40, unit: 'breaths/min', criticalLow: 10, criticalHigh: 35 },
    // EMERGENCY STABILIZATION: SpO2 < 90 is blocked (changed from 70)
    spo2: { min: 90, max: 100, unit: '%', criticalLow: 92 },
    sbp: { min: 60, max: 250, unit: 'mmHg', criticalLow: 80, criticalHigh: 200 },
    dbp: { min: 30, max: 150, unit: 'mmHg', criticalLow: 50, criticalHigh: 120 },
    map: { min: 40, max: 180, unit: 'mmHg' },
    pulse_pressure: { min: 20, max: 100, unit: 'mmHg' },
    hydration: { min: 0, max: 100, unit: '%' },
  },
  metabolic: {
    glucose: { min: 30, max: 500, unit: 'mg/dL', criticalLow: 50, criticalHigh: 400 },
    hba1c: { min: 3.5, max: 15, unit: '%', criticalHigh: 12 },
    triglycerides: { min: 30, max: 1000, unit: 'mg/dL', criticalHigh: 500 },
    total_cholesterol: { min: 100, max: 400, unit: 'mg/dL' },
    hdl: { min: 15, max: 100, unit: 'mg/dL' },
    ldl: { min: 40, max: 300, unit: 'mg/dL', criticalHigh: 190 },
    metabolic_age: { min: 15, max: 120, unit: 'years' },
  },
  electrolytes: {
    sodium: { min: 120, max: 160, unit: 'mEq/L', criticalLow: 125, criticalHigh: 155 },
    potassium: { min: 2.5, max: 7.0, unit: 'mEq/L', criticalLow: 3.0, criticalHigh: 6.0 },
    chloride: { min: 90, max: 115, unit: 'mEq/L' },
    calcium: { min: 7.0, max: 12.0, unit: 'mg/dL', criticalLow: 7.5, criticalHigh: 11.5 },
    magnesium: { min: 1.0, max: 3.0, unit: 'mEq/L', criticalLow: 1.3, criticalHigh: 2.5 },
    phosphate: { min: 2.0, max: 6.0, unit: 'mg/dL' },
    bicarbonate: { min: 18, max: 32, unit: 'mEq/L' },
  },
  renal: {
    creatinine: { min: 0.3, max: 15, unit: 'mg/dL', criticalHigh: 10 },
    urea: { min: 5, max: 100, unit: 'mg/dL', criticalHigh: 80 },
    bun: { min: 5, max: 100, unit: 'mg/dL' },
    egfr: { min: 5, max: 150, unit: 'mL/min/1.73m²', criticalLow: 15 },
    uric_acid: { min: 2, max: 12, unit: 'mg/dL', criticalHigh: 10 },
    albumin: { min: 2, max: 6, unit: 'g/dL', criticalLow: 2.5 },
    protein: { min: 4, max: 10, unit: 'g/dL' },
  },
  neuro: {
    fatigue_score: { min: 0, max: 100, unit: 'score' },
    attention_score: { min: 0, max: 100, unit: 'score' },
    stress_score: { min: 0, max: 100, unit: 'score' },
    cognitive_load: { min: 0, max: 100, unit: 'score' },
    mental_clarity: { min: 0, max: 100, unit: 'score' },
    anxiety_index: { min: 0, max: 100, unit: 'score' },
    depression_risk: { min: 0, max: 100, unit: 'score' },
  },
  circadian: {
    stability_index: { min: 0, max: 100, unit: 'score' },
    sleep_debt: { min: 0, max: 100, unit: 'score' },
    phase_shift: { min: -12, max: 12, unit: 'hours' },
    amplitude: { min: 0, max: 100, unit: 'score' },
    mesor: { min: 0, max: 100, unit: 'score' },
    acrophase_offset: { min: -6, max: 6, unit: 'hours' },
  },
} as const;

// ============================================================================
// BOUND VALIDATION FUNCTIONS
// ============================================================================

/**
 * Get bounds for a specific parameter in a domain
 */
export function getParameterBounds(domain: DomainType, parameter: string): ParameterBound | null {
  const domainBounds = PHYSIOLOGICAL_BOUNDS[domain];
  if (!domainBounds) return null;
  
  return (domainBounds as Record<string, ParameterBound>)[parameter] ?? null;
}

/**
 * Validate a value against physiological bounds
 * 
 * If value is out of bounds:
 *   - Returns NULL output
 *   - quality_flag = "out_of_bounds"
 *   - NO soft clipping, NO normalization
 * 
 * @param domain - The domain type
 * @param parameter - The parameter name
 * @param value - The value to validate
 * @param confidence - The confidence score
 * @param timeWindow - The time window
 * @returns PhysiologicalOutput with value or NULL
 */
export function validateBounds(
  domain: DomainType,
  parameter: string,
  value: number | null | undefined,
  confidence: number,
  timeWindow: TimeWindow
): PhysiologicalOutput<number> {
  // NULL or undefined input → NULL output
  if (value === null || value === undefined || !isFinite(value)) {
    return createNullOutput('insufficient_signal', timeWindow);
  }

  const bounds = getParameterBounds(domain, parameter);
  
  // No bounds defined → pass through with warning
  if (!bounds) {
    console.warn(`[PhysiologicalBounds] No bounds defined for ${domain}.${parameter}`);
    return {
      value,
      confidence_score: confidence,
      source_type: 'derived',
      time_window: timeWindow,
      quality_flag: 'valid'
    };
  }

  // Check bounds - NO SOFT CLIPPING
  if (value < bounds.min || value > bounds.max) {
    console.warn(
      `[PhysiologicalBounds] Value out of bounds: ${domain}.${parameter} = ${value} ` +
      `(valid range: ${bounds.min}-${bounds.max} ${bounds.unit})`
    );
    return createNullOutput('out_of_bounds', timeWindow);
  }

  // Value is within bounds
  return {
    value,
    confidence_score: confidence,
    source_type: 'derived',
    time_window: timeWindow,
    quality_flag: 'valid'
  };
}

/**
 * Batch validate multiple parameters
 */
export function validateMultipleBounds(
  domain: DomainType,
  values: Record<string, number | null | undefined>,
  confidence: number,
  timeWindow: TimeWindow
): Record<string, PhysiologicalOutput<number>> {
  const results: Record<string, PhysiologicalOutput<number>> = {};
  
  for (const [parameter, value] of Object.entries(values)) {
    results[parameter] = validateBounds(domain, parameter, value, confidence, timeWindow);
  }
  
  return results;
}

/**
 * Check if a value is within critical bounds
 * Returns true if value is critically low or high
 */
export function isCriticalValue(
  domain: DomainType,
  parameter: string,
  value: number | null | undefined
): { isCritical: boolean; type: 'low' | 'high' | 'none'; message?: string } {
  if (value === null || value === undefined || !isFinite(value)) {
    return { isCritical: false, type: 'none' };
  }

  const bounds = getParameterBounds(domain, parameter);
  if (!bounds) {
    return { isCritical: false, type: 'none' };
  }

  if (bounds.criticalLow !== undefined && value < bounds.criticalLow) {
    return {
      isCritical: true,
      type: 'low',
      message: `Critically low ${parameter}: ${value} ${bounds.unit} (< ${bounds.criticalLow})`
    };
  }

  if (bounds.criticalHigh !== undefined && value > bounds.criticalHigh) {
    return {
      isCritical: true,
      type: 'high',
      message: `Critically high ${parameter}: ${value} ${bounds.unit} (> ${bounds.criticalHigh})`
    };
  }

  return { isCritical: false, type: 'none' };
}

/**
 * Get all parameter names for a domain
 */
export function getDomainParameters(domain: DomainType): string[] {
  const domainBounds = PHYSIOLOGICAL_BOUNDS[domain];
  if (!domainBounds) return [];
  return Object.keys(domainBounds);
}

/**
 * Validate that a value can be displayed (not out of bounds)
 */
export function canDisplayValue(
  domain: DomainType,
  parameter: string,
  value: number | null | undefined
): boolean {
  if (value === null || value === undefined || !isFinite(value)) {
    return false;
  }

  const bounds = getParameterBounds(domain, parameter);
  if (!bounds) return true; // No bounds = allow display

  return value >= bounds.min && value <= bounds.max;
}
