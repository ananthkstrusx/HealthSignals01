/**
 * Booster 5: Cardio-Respiratory Coupling Validation
 * 
 * Cross-validates heart rate, HRV, respiratory rate, and breathing regularity.
 * If coupling violates known physiological relationships, reduces confidence
 * and triggers secondary estimation logic.
 */

import { CouplingValidationResult, BoosterResult } from './types';

// Physiological coupling relationships
const COUPLING_RULES = {
  // HR-RR coupling (Respiratory Sinus Arrhythmia)
  hrRrCoupling: {
    expectedRatio: { min: 3.5, max: 7 }, // HR/RR ratio typically 4-6
    weight: 0.3
  },
  // HRV-RR coupling
  hrvRrCoupling: {
    // Higher RR should show higher HRV component
    minHrvAtHighRr: 20, // ms
    weight: 0.25
  },
  // HR-HRV inverse coupling
  hrHrvInverse: {
    // High HR = low HRV generally
    threshold: { hrAbove: 100, hrvBelow: 50 },
    weight: 0.25
  },
  // Breathing regularity impact
  breathingRegularity: {
    // Irregular breathing affects HRV
    irregularityThreshold: 0.3,
    weight: 0.2
  }
};

export class CardioRespiratoryCouplingEngine {
  private lastValidation: CouplingValidationResult | null = null;

  constructor() {}

  /**
   * Calculate breathing regularity from RR intervals or respiratory signal
   */
  calculateBreathingRegularity(respiratorySignal?: number[]): number {
    if (!respiratorySignal || respiratorySignal.length < 10) {
      return 0.8; // Assume regular if no signal
    }

    // Calculate coefficient of variation of breath intervals
    const mean = respiratorySignal.reduce((a, b) => a + b, 0) / respiratorySignal.length;
    const variance = respiratorySignal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / respiratorySignal.length;
    const std = Math.sqrt(variance);
    const cv = mean > 0 ? std / mean : 0;

    // Convert to regularity score (0-1, higher = more regular)
    return Math.max(0, 1 - cv);
  }

  /**
   * Validate HR-RR coupling
   */
  validateHrRrCoupling(hr: number, rr: number): { valid: boolean; violation?: string } {
    const ratio = hr / rr;
    const { expectedRatio } = COUPLING_RULES.hrRrCoupling;

    if (ratio < expectedRatio.min || ratio > expectedRatio.max) {
      return {
        valid: false,
        violation: `HR/RR ratio (${ratio.toFixed(1)}) outside expected range (${expectedRatio.min}-${expectedRatio.max})`
      };
    }

    return { valid: true };
  }

  /**
   * Validate HRV-RR coupling
   */
  validateHrvRrCoupling(hrv_ms: number, rr: number): { valid: boolean; violation?: string } {
    // At higher respiratory rates, expect less HRV (less RSA)
    // At lower respiratory rates (deep breathing), expect more HRV
    
    if (rr < 10 && hrv_ms < COUPLING_RULES.hrvRrCoupling.minHrvAtHighRr) {
      return {
        valid: false,
        violation: `Low HRV (${hrv_ms}ms) unexpected at low respiratory rate (${rr}/min)`
      };
    }

    return { valid: true };
  }

  /**
   * Validate HR-HRV inverse relationship
   */
  validateHrHrvInverse(hr: number, hrv_ms: number): { valid: boolean; violation?: string } {
    const { threshold } = COUPLING_RULES.hrHrvInverse;

    // High HR with high HRV is unusual
    if (hr > threshold.hrAbove && hrv_ms > 80) {
      return {
        valid: false,
        violation: `High HRV (${hrv_ms}ms) unusual with high HR (${hr}bpm)`
      };
    }

    // Very low HR with very low HRV could indicate issues
    if (hr < 50 && hrv_ms < 20) {
      return {
        valid: false,
        violation: `Low HRV (${hrv_ms}ms) with bradycardia (${hr}bpm) may need review`
      };
    }

    return { valid: true };
  }

  /**
   * Calculate coupling strength score
   */
  calculateCouplingStrength(
    hr: number,
    hrv_ms: number,
    rr: number,
    breathingRegularity: number
  ): number {
    let score = 1.0;

    // HR-RR coupling contribution
    const hrRrRatio = hr / rr;
    const idealRatio = 5;
    const ratioDeviation = Math.abs(hrRrRatio - idealRatio) / idealRatio;
    score -= ratioDeviation * COUPLING_RULES.hrRrCoupling.weight;

    // HRV-RR coupling contribution
    // Expected HRV should scale somewhat with respiratory pattern
    const expectedHrv = rr < 12 ? 60 : rr < 18 ? 45 : 30;
    const hrvDeviation = Math.abs(hrv_ms - expectedHrv) / expectedHrv;
    score -= hrvDeviation * 0.5 * COUPLING_RULES.hrvRrCoupling.weight;

    // HR-HRV inverse contribution
    const expectedHrvForHr = Math.max(20, 100 - hr * 0.6);
    const inverseDeviation = Math.abs(hrv_ms - expectedHrvForHr) / expectedHrvForHr;
    score -= inverseDeviation * 0.3 * COUPLING_RULES.hrHrvInverse.weight;

    // Breathing regularity contribution
    score *= (0.7 + breathingRegularity * 0.3);

    return Math.max(0, Math.min(1, score));
  }

  /**
   * Perform full coupling validation
   */
  validate(
    hr: number,
    hrv_ms: number,
    rr: number,
    respiratorySignal?: number[]
  ): CouplingValidationResult {
    const violations: string[] = [];

    // Individual validations
    const hrRrResult = this.validateHrRrCoupling(hr, rr);
    if (!hrRrResult.valid && hrRrResult.violation) {
      violations.push(hrRrResult.violation);
    }

    const hrvRrResult = this.validateHrvRrCoupling(hrv_ms, rr);
    if (!hrvRrResult.valid && hrvRrResult.violation) {
      violations.push(hrvRrResult.violation);
    }

    const hrHrvResult = this.validateHrHrvInverse(hr, hrv_ms);
    if (!hrHrvResult.valid && hrHrvResult.violation) {
      violations.push(hrHrvResult.violation);
    }

    // Calculate breathing regularity
    const breathingRegularity = this.calculateBreathingRegularity(respiratorySignal);

    // Calculate coupling strength
    const couplingStrength = this.calculateCouplingStrength(hr, hrv_ms, rr, breathingRegularity);

    // Determine if secondary estimation should be triggered
    const secondaryEstimateTriggered = violations.length >= 2 || couplingStrength < 0.5;

    this.lastValidation = {
      isValid: violations.length === 0,
      couplingStrength,
      violations,
      secondaryEstimateTriggered
    };

    return this.lastValidation;
  }

  /**
   * Apply cardio-respiratory coupling booster
   */
  apply(
    biomarkers: Record<string, { value: number; confidence: number }>,
    respiratorySignal?: number[]
  ): BoosterResult {
    const hr = biomarkers.HR?.value || 70;
    const hrv_ms = biomarkers.HRV_ms?.value || 40;
    const rr = biomarkers.RR?.value || 15;

    const validation = this.validate(hr, hrv_ms, rr, respiratorySignal);
    const warnings: string[] = [...validation.violations];

    // Calculate confidence modifier
    let confidenceModifier = 1.0;

    if (validation.isValid) {
      // Boost confidence when coupling is valid
      confidenceModifier = 1.0 + validation.couplingStrength * 0.1;
    } else {
      // Reduce confidence based on number of violations
      confidenceModifier = Math.max(0.6, 1.0 - validation.violations.length * 0.1);
    }

    if (validation.secondaryEstimateTriggered) {
      warnings.push('Secondary estimation logic triggered due to coupling anomalies');
      confidenceModifier *= 0.9;
    }

    const metadata: Record<string, any> = {
      couplingStrength: validation.couplingStrength,
      violationCount: validation.violations.length,
      secondaryEstimateTriggered: validation.secondaryEstimateTriggered,
      breathingRegularity: this.calculateBreathingRegularity(respiratorySignal)
    };

    return {
      success: true,
      confidenceModifier,
      warnings,
      metadata
    };
  }

  /**
   * Get last validation result
   */
  getLastValidation(): CouplingValidationResult | null {
    return this.lastValidation;
  }

  /**
   * Reset validation state
   */
  reset(): void {
    this.lastValidation = null;
  }
}

// Factory function
export function createCouplingEngine(): CardioRespiratoryCouplingEngine {
  return new CardioRespiratoryCouplingEngine();
}
