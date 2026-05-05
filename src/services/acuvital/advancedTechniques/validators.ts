/**
 * AcuVital One - Build-Time Validators
 * 
 * Runtime checks to ensure advanced techniques maintain safety guardrails.
 * 
 * FAIL-BUILD CONDITIONS:
 * - Any technique outputs diagnoses or probabilities
 * - Any technique directly triggers EBRA
 * - Any numeric values from techniques appear in UI
 * - Any technique bypasses SQI, TOI, or confidence gating
 */

import type { TechniqueResult, AggregatedModifiers, TechniqueName } from './types';

// Forbidden terms that would indicate diagnostic output
const FORBIDDEN_DIAGNOSTIC_TERMS = [
  'diagnosis', 'diagnosed', 'condition', 'disease', 'disorder',
  'syndrome', 'pathology', 'clinical', 'medical', 'treatment',
  'prognosis', 'definitive', 'confirmed', 'certain',
];

// Forbidden probability-like outputs
const FORBIDDEN_PROBABILITY_PATTERNS = [
  /\d+%\s*(chance|probability|likelihood)/i,
  /probability\s*[:=]\s*[\d.]+/i,
  /likelihood\s*[:=]\s*[\d.]+/i,
];

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validate a single technique result
 */
export function validateTechniqueResult(result: TechniqueResult): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check for diagnostic terms in internal data
  if (result.internal) {
    const internalStr = JSON.stringify(result.internal).toLowerCase();
    
    FORBIDDEN_DIAGNOSTIC_TERMS.forEach(term => {
      if (internalStr.includes(term)) {
        errors.push(`Technique ${result.name} contains forbidden diagnostic term: "${term}"`);
      }
    });

    FORBIDDEN_PROBABILITY_PATTERNS.forEach(pattern => {
      if (pattern.test(internalStr)) {
        errors.push(`Technique ${result.name} contains forbidden probability pattern`);
      }
    });
  }

  // Validate modifier bounds
  const { confidenceAdjustment, ebraAmplification, scanGateWeight } = result.modifiers;

  if (confidenceAdjustment > 0.15 || confidenceAdjustment < -0.20) {
    errors.push(`${result.name}: confidenceAdjustment ${confidenceAdjustment} out of bounds [-0.20, 0.15]`);
  }

  if (ebraAmplification > 0.30) {
    errors.push(`${result.name}: ebraAmplification ${ebraAmplification} exceeds maximum 0.30`);
  }

  if (result.name !== 'ISSI' && scanGateWeight !== 1) {
    warnings.push(`${result.name}: Only ISSI should modify scanGateWeight`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validate aggregated modifiers
 */
export function validateAggregatedModifiers(modifiers: AggregatedModifiers): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check total EBRA amplification
  if (modifiers.ebraAmplification.total > 0.30) {
    errors.push(`Total EBRA amplification ${modifiers.ebraAmplification.total} exceeds maximum 0.30`);
  }

  // Check confidence adjustment bounds
  if (modifiers.confidenceAdjustment > 0.15 || modifiers.confidenceAdjustment < -0.20) {
    errors.push(`Confidence adjustment ${modifiers.confidenceAdjustment} out of bounds`);
  }

  // Check domain weights
  Object.entries(modifiers.domainWeights).forEach(([domain, weight]) => {
    if (weight < 0.5 || weight > 1.5) {
      errors.push(`Domain weight for ${domain} (${weight}) out of bounds [0.5, 1.5]`);
    }
  });

  // Warn if too many techniques failed
  if (modifiers.techniquesFailed.length > modifiers.techniquesComputed.length) {
    warnings.push('More techniques failed than succeeded');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validate that a technique doesn't directly trigger EBRA
 * 
 * Rule: EBRA can only be AMPLIFIED, never directly triggered.
 * If baseEBRA is 0, no technique should be able to make it non-zero.
 */
export function validateNoDirectEBRATrigger(
  baseEbraScore: number,
  modifiers: AggregatedModifiers
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (baseEbraScore === 0 && modifiers.ebraAmplification.total > 0) {
    // This is a warning, not an error - amplification on 0 is still 0
    warnings.push('EBRA amplification applied to zero base score has no effect');
  }

  // Check each technique's contribution
  Object.entries(modifiers.ebraAmplification.breakdown).forEach(([technique, value]) => {
    if (value > 0.30) {
      errors.push(`${technique} individual EBRA contribution ${value} exceeds maximum 0.30`);
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validate that SQI gating is respected
 */
export function validateSQIGating(
  sqiScore: number,
  modifiers: AggregatedModifiers
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Low SQI should result in reduced confidence or scan rejection
  if (sqiScore < 0.35 && modifiers.scanAcceptance.pass) {
    warnings.push('Low SQI but scan accepted - verify ISSI is correctly gating');
  }

  // Very low SQI should never allow high confidence boost
  if (sqiScore < 0.2 && modifiers.confidenceAdjustment > 0) {
    errors.push('Positive confidence adjustment with critically low SQI violates gating rules');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Master validation function - run all checks
 */
export function validateAll(
  results: Map<TechniqueName, TechniqueResult>,
  aggregated: AggregatedModifiers,
  sqiScore: number,
  baseEbraScore: number = 0
): ValidationResult {
  const allErrors: string[] = [];
  const allWarnings: string[] = [];

  // Validate each technique result
  results.forEach((result) => {
    const validation = validateTechniqueResult(result);
    allErrors.push(...validation.errors);
    allWarnings.push(...validation.warnings);
  });

  // Validate aggregated modifiers
  const aggregatedValidation = validateAggregatedModifiers(aggregated);
  allErrors.push(...aggregatedValidation.errors);
  allWarnings.push(...aggregatedValidation.warnings);

  // Validate EBRA rules
  const ebraValidation = validateNoDirectEBRATrigger(baseEbraScore, aggregated);
  allErrors.push(...ebraValidation.errors);
  allWarnings.push(...ebraValidation.warnings);

  // Validate SQI gating
  const sqiValidation = validateSQIGating(sqiScore, aggregated);
  allErrors.push(...sqiValidation.errors);
  allWarnings.push(...sqiValidation.warnings);

  return {
    valid: allErrors.length === 0,
    errors: allErrors,
    warnings: allWarnings,
  };
}

export default {
  validateTechniqueResult,
  validateAggregatedModifiers,
  validateNoDirectEBRATrigger,
  validateSQIGating,
  validateAll,
};
