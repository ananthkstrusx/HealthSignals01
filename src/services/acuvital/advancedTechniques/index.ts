/**
 * AcuVital One - Advanced Techniques Layer
 * 
 * Public exports for the layered overlay architecture.
 * 
 * This module provides 8 advanced non-invasive techniques that produce
 * modifiers for confidence, EBRA amplification, and risk band weighting.
 * 
 * SAFETY GUARDRAILS:
 * - Techniques produce MODIFIERS only, never final values
 * - No diagnoses, probabilities, or numeric vitals exposed to UI
 * - ISSI is the ONLY technique that can gate scan acceptance
 * - EBRA is AMPLIFIED, never directly triggered
 * - All outputs pass through SQI, TOI, and confidence gating
 */

// Types
export type {
  TechniqueInput,
  TechniqueModifiers,
  TechniqueMetadata,
  TechniqueResult,
  TechniqueResultMap,
  TechniqueName,
  TechniqueConfig,
  AdvancedTechniquesConfig,
  AggregatedModifiers,
  PTVResult,
  MRAResult,
  CRPCResult,
  RCPLResult,
  OBVVResult,
  EPDResult,
  ISSIResult,
  LSLIResult,
} from './types';

export { 
  DEFAULT_TECHNIQUES_CONFIG, 
  EMPTY_MODIFIERS,
  createFailedResult,
} from './types';

// Technique computations (for direct access if needed)
export { default as computePTV } from './ptv';
export { default as computeMRA } from './mra';
export { default as computeCRPC } from './crpc';
export { default as computeRCPL } from './rcpl';
export { default as computeOBVV } from './obvv';
export { default as computeEPD } from './epd';
export { default as computeISSI } from './issi';
export { default as computeLSLI } from './lsli';

// Modifiers registry
export {
  aggregateModifiers,
  createEmptyModifiers,
  applyConfidenceModifiers,
  applyEBRAModifiers,
  getDomainWeight,
} from './modifiersRegistry';

// Orchestrator
export {
  executeAllTechniques,
  executeSelectedTechniques,
  executeSingleTechnique,
  getAvailableTechniques,
  checkTechniqueInputs,
} from './techniqueOrchestrator';

export type { OrchestratorResult } from './techniqueOrchestrator';

// Validators
export {
  validateTechniqueResult,
  validateAggregatedModifiers,
  validateNoDirectEBRATrigger,
  validateSQIGating,
  validateAll,
} from './validators';

export type { ValidationResult } from './validators';

/**
 * Convenience function: Run all techniques and validate
 */
export async function runAdvancedTechniques(
  input: import('./types').TechniqueInput,
  config?: import('./types').AdvancedTechniquesConfig
) {
  const { executeAllTechniques } = await import('./techniqueOrchestrator');
  const { validateAll } = await import('./validators');

  const result = await executeAllTechniques(input, config);
  
  // Run validation
  const validation = validateAll(
    result.results,
    result.aggregated,
    input.sqiScore
  );

  if (!validation.valid) {
    console.error('[AdvancedTechniques] Validation errors:', validation.errors);
  }

  if (validation.warnings.length > 0) {
    console.warn('[AdvancedTechniques] Validation warnings:', validation.warnings);
  }

  return {
    ...result,
    validation,
  };
}
