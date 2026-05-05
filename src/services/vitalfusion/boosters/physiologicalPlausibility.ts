/**
 * Booster 1: Physiological Plausibility Engine
 * 
 * Validates VitalFusion outputs against known physiological feasibility.
 * Applies soft dampening and confidence reduction for implausible values.
 * Does NOT hard-reject outputs.
 */

import { PlausibilityCheckResult, PlausibilityViolation, BoosterResult } from './types';

// Physiological bounds and rate-of-change limits
const PHYSIOLOGICAL_BOUNDS = {
  HR: { min: 30, max: 220, maxChangePerSecond: 15 },
  HRV_ms: { min: 5, max: 300, maxChangePerSecond: 50 },
  RR: { min: 4, max: 40, maxChangePerSecond: 5 },
  SpO2: { min: 70, max: 100, maxChangePerSecond: 3 },
  SBP: { min: 60, max: 250, maxChangePerSecond: 20 },
  DBP: { min: 40, max: 150, maxChangePerSecond: 15 },
  Temperature: { min: 95, max: 106, maxChangePerSecond: 0.5 },
  Glucose: { min: 30, max: 500, maxChangePerSecond: 50 },
  Hb: { min: 4, max: 20, maxChangePerSecond: 0.5 },
  HbA1C: { min: 3.5, max: 15, maxChangePerSecond: 0.1 },
  Cholesterol: { min: 80, max: 400, maxChangePerSecond: 10 },
  Bilirubin: { min: 0.1, max: 15, maxChangePerSecond: 0.5 },
  Hydration: { min: 30, max: 100, maxChangePerSecond: 5 },
};

// Physiological coupling rules
const COUPLING_RULES = [
  { 
    name: 'HR-HRV inverse relationship',
    check: (values: Record<string, number>) => {
      if (values.HR > 120 && values.HRV_ms > 80) return false;
      if (values.HR < 50 && values.HRV_ms < 30) return false;
      return true;
    },
    damping: 0.85
  },
  {
    name: 'SpO2-HR coupling',
    check: (values: Record<string, number>) => {
      // Low SpO2 should increase HR (compensatory)
      if (values.SpO2 < 90 && values.HR < 70) return false;
      return true;
    },
    damping: 0.9
  },
  {
    name: 'BP-HR relationship',
    check: (values: Record<string, number>) => {
      // Very high BP should not occur with very low HR
      if (values.SBP > 180 && values.HR < 50) return false;
      return true;
    },
    damping: 0.9
  },
  {
    name: 'Glucose-HbA1C correlation',
    check: (values: Record<string, number>) => {
      // High glucose should correlate with higher HbA1C
      const expectedHbA1C = 4.5 + (values.Glucose - 70) / 30;
      const deviation = Math.abs(values.HbA1C - expectedHbA1C);
      return deviation < 3;
    },
    damping: 0.88
  },
];

// Previous values store for rate-of-change validation
const previousValues: Map<string, { value: number; timestamp: number }> = new Map();

export class PhysiologicalPlausibilityEngine {
  private sessionId: string;

  constructor(sessionId: string) {
    this.sessionId = sessionId;
  }

  /**
   * Validate biomarker against physiological bounds
   */
  validateBounds(
    parameter: string,
    value: number
  ): PlausibilityViolation | null {
    const bounds = PHYSIOLOGICAL_BOUNDS[parameter as keyof typeof PHYSIOLOGICAL_BOUNDS];
    if (!bounds) return null;

    if (value < bounds.min) {
      return {
        parameter,
        reason: `Below physiological minimum (${bounds.min})`,
        severity: 'soft',
        adjustment: bounds.min + (value - bounds.min) * 0.3 // Soft clamp
      };
    }

    if (value > bounds.max) {
      return {
        parameter,
        reason: `Above physiological maximum (${bounds.max})`,
        severity: 'soft',
        adjustment: bounds.max - (value - bounds.max) * 0.3 // Soft clamp
      };
    }

    return null;
  }

  /**
   * Validate rate of change
   */
  validateRateOfChange(
    parameter: string,
    value: number,
    timestamp: number
  ): PlausibilityViolation | null {
    const bounds = PHYSIOLOGICAL_BOUNDS[parameter as keyof typeof PHYSIOLOGICAL_BOUNDS];
    if (!bounds) return null;

    const key = `${this.sessionId}_${parameter}`;
    const previous = previousValues.get(key);

    if (previous) {
      const timeDeltaSeconds = (timestamp - previous.timestamp) / 1000;
      if (timeDeltaSeconds > 0) {
        const rateOfChange = Math.abs(value - previous.value) / timeDeltaSeconds;
        
        if (rateOfChange > bounds.maxChangePerSecond) {
          const maxAllowedChange = bounds.maxChangePerSecond * timeDeltaSeconds;
          const direction = value > previous.value ? 1 : -1;
          const dampedValue = previous.value + direction * maxAllowedChange * 0.8;
          
          previousValues.set(key, { value, timestamp });
          
          return {
            parameter,
            reason: `Rate of change exceeds physiological limit`,
            severity: 'soft',
            adjustment: dampedValue
          };
        }
      }
    }

    previousValues.set(key, { value, timestamp });
    return null;
  }

  /**
   * Check physiological coupling rules
   */
  validateCoupling(values: Record<string, number>): PlausibilityViolation[] {
    const violations: PlausibilityViolation[] = [];

    for (const rule of COUPLING_RULES) {
      if (!rule.check(values)) {
        violations.push({
          parameter: rule.name,
          reason: `Physiological coupling violation: ${rule.name}`,
          severity: 'soft',
          adjustment: rule.damping
        });
      }
    }

    return violations;
  }

  /**
   * Full plausibility check
   */
  check(
    biomarkers: Record<string, { value: number; confidence: number }>,
    timestamp: number = Date.now()
  ): PlausibilityCheckResult {
    const violations: PlausibilityViolation[] = [];
    const values: Record<string, number> = {};

    // Extract values
    for (const [key, data] of Object.entries(biomarkers)) {
      values[key] = data.value;
    }

    // Check bounds and rate of change for each parameter
    for (const [param, data] of Object.entries(biomarkers)) {
      const boundsViolation = this.validateBounds(param, data.value);
      if (boundsViolation) violations.push(boundsViolation);

      const rateViolation = this.validateRateOfChange(param, data.value, timestamp);
      if (rateViolation) violations.push(rateViolation);
    }

    // Check coupling rules
    const couplingViolations = this.validateCoupling(values);
    violations.push(...couplingViolations);

    // Calculate damping factor
    let dampingFactor = 1.0;
    for (const violation of violations) {
      if (violation.severity === 'soft') {
        dampingFactor *= 0.95;
      }
    }

    return {
      isPlausible: violations.length === 0,
      dampingFactor: Math.max(0.5, dampingFactor),
      violations
    };
  }

  /**
   * Apply plausibility corrections
   */
  applyCorrections(
    biomarkers: Record<string, { value: number; confidence: number }>
  ): BoosterResult {
    const result = this.check(biomarkers);
    const warnings: string[] = [];
    const metadata: Record<string, any> = {
      violations: result.violations.length,
      dampingFactor: result.dampingFactor
    };

    for (const violation of result.violations) {
      warnings.push(`${violation.parameter}: ${violation.reason}`);
    }

    return {
      success: true,
      confidenceModifier: result.dampingFactor,
      warnings,
      metadata
    };
  }

  /**
   * Reset session state
   */
  reset(): void {
    const prefix = `${this.sessionId}_`;
    for (const key of previousValues.keys()) {
      if (key.startsWith(prefix)) {
        previousValues.delete(key);
      }
    }
  }
}

// Factory function
export function createPlausibilityEngine(sessionId: string): PhysiologicalPlausibilityEngine {
  return new PhysiologicalPlausibilityEngine(sessionId);
}
