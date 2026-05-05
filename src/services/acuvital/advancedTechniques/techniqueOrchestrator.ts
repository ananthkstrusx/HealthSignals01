/**
 * AcuVital One - Technique Orchestrator
 * 
 * Manages parallel execution of all advanced techniques.
 * Supports graceful degradation if individual techniques fail.
 * 
 * SAFETY:
 * - All techniques run in parallel (no blocking)
 * - Failed techniques don't block others
 * - Full audit trail of execution
 */

import type { 
  TechniqueInput, 
  TechniqueResult, 
  TechniqueResultMap, 
  TechniqueName,
  AdvancedTechniquesConfig,
  AggregatedModifiers,
} from './types';
import { DEFAULT_TECHNIQUES_CONFIG, createFailedResult } from './types';
import { aggregateModifiers, createEmptyModifiers } from './modifiersRegistry';

// Import technique computations
import computePTV from './ptv';
import computeMRA from './mra';
import computeCRPC from './crpc';
import computeRCPL from './rcpl';
import computeOBVV from './obvv';
import computeEPD from './epd';
import computeISSI from './issi';
import computeLSLI from './lsli';
import computeMRI from './mri';
import computeVRS from './vrs';
import computeNRI from './nri';
import computeRDT from './rdt';
import computePAI from './pai';

// Technique computation registry
const TECHNIQUE_REGISTRY: Record<TechniqueName, (input: TechniqueInput) => Promise<TechniqueResult>> = {
  PTV: computePTV,
  MRA: computeMRA,
  CRPC: computeCRPC,
  RCPL: computeRCPL,
  OBVV: computeOBVV,
  EPD: computeEPD,
  ISSI: computeISSI,
  LSLI: computeLSLI,
  MRI: computeMRI,
  VRS: computeVRS,
  NRI: computeNRI,
  RDT: computeRDT,
  PAI: computePAI,
};

export interface OrchestratorResult {
  results: TechniqueResultMap;
  aggregated: AggregatedModifiers;
  executionTimeMs: number;
  success: boolean;
  errors: string[];
}

/**
 * Execute all enabled advanced techniques in parallel
 */
export async function executeAllTechniques(
  input: TechniqueInput,
  config: AdvancedTechniquesConfig = DEFAULT_TECHNIQUES_CONFIG
): Promise<OrchestratorResult> {
  const startTime = performance.now();
  const results: TechniqueResultMap = new Map();
  const errors: string[] = [];

  // Check global enable flag
  if (!config.globalEnabled) {
    return {
      results: new Map(),
      aggregated: createEmptyModifiers(),
      executionTimeMs: performance.now() - startTime,
      success: true,
      errors: [],
    };
  }

  // Get enabled techniques
  const enabledTechniques = (Object.keys(config.techniques) as TechniqueName[])
    .filter(name => config.techniques[name].enabled);

  if (enabledTechniques.length === 0) {
    return {
      results: new Map(),
      aggregated: createEmptyModifiers(),
      executionTimeMs: performance.now() - startTime,
      success: true,
      errors: [],
    };
  }

  // Execute all techniques in parallel
  const promises = enabledTechniques.map(async (name) => {
    try {
      const compute = TECHNIQUE_REGISTRY[name];
      if (!compute) {
        throw new Error(`Unknown technique: ${name}`);
      }
      const result = await compute(input);
      return { name, result };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      errors.push(`${name}: ${errorMsg}`);
      
      if (config.gracefulDegradation) {
        return { name, result: createFailedResult(name, errorMsg) };
      }
      throw error;
    }
  });

  try {
    const outcomes = await Promise.all(promises);
    
    outcomes.forEach(({ name, result }) => {
      results.set(name, result);
    });
  } catch (error) {
    // If graceful degradation is off and any technique fails
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    errors.push(`Orchestration failed: ${errorMsg}`);
    
    return {
      results,
      aggregated: createEmptyModifiers(),
      executionTimeMs: performance.now() - startTime,
      success: false,
      errors,
    };
  }

  // Aggregate all results
  const aggregated = aggregateModifiers(results, config);

  return {
    results,
    aggregated,
    executionTimeMs: performance.now() - startTime,
    success: true,
    errors,
  };
}

/**
 * Execute a subset of techniques
 */
export async function executeSelectedTechniques(
  input: TechniqueInput,
  techniqueNames: TechniqueName[],
  config: AdvancedTechniquesConfig = DEFAULT_TECHNIQUES_CONFIG
): Promise<OrchestratorResult> {
  // Create a modified config with only selected techniques enabled
  const modifiedConfig: AdvancedTechniquesConfig = {
    ...config,
    techniques: { ...config.techniques },
  };

  (Object.keys(modifiedConfig.techniques) as TechniqueName[]).forEach(name => {
    modifiedConfig.techniques[name] = {
      ...modifiedConfig.techniques[name],
      enabled: techniqueNames.includes(name),
    };
  });

  return executeAllTechniques(input, modifiedConfig);
}

/**
 * Execute a single technique
 */
export async function executeSingleTechnique(
  input: TechniqueInput,
  techniqueName: TechniqueName
): Promise<TechniqueResult> {
  const compute = TECHNIQUE_REGISTRY[techniqueName];
  
  if (!compute) {
    return createFailedResult(techniqueName, `Unknown technique: ${techniqueName}`);
  }

  try {
    return await compute(input);
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    return createFailedResult(techniqueName, errorMsg);
  }
}

/**
 * Get list of available techniques
 */
export function getAvailableTechniques(): TechniqueName[] {
  return Object.keys(TECHNIQUE_REGISTRY) as TechniqueName[];
}

/**
 * Check if required inputs are available for a technique
 */
export function checkTechniqueInputs(
  input: TechniqueInput,
  techniqueName: TechniqueName
): { valid: boolean; missing: string[] } {
  const missing: string[] = [];

  switch (techniqueName) {
    case 'PTV':
      if (!input.pulseTiming) missing.push('pulseTiming');
      break;
    case 'MRA':
      if (!input.normalizedOD?.G) missing.push('normalizedOD.G');
      break;
    case 'CRPC':
      if (!input.roiPhaseData) missing.push('roiPhaseData');
      break;
    case 'RCPL':
      if (!input.respiratorySignal) missing.push('respiratorySignal');
      break;
    case 'OBVV':
      if (!input.normalizedOD) missing.push('normalizedOD');
      break;
    case 'EPD':
      // Optional inputs, always valid
      break;
    case 'ISSI':
      if (!input.normalizedOD?.G) missing.push('normalizedOD.G');
      break;
    case 'LSLI':
      // Can derive from normalizedOD, always valid if OD present
      if (!input.normalizedOD?.G && !input.hrDrift && !input.rmssd) {
        missing.push('hrDrift or rmssd or normalizedOD.G');
      }
      break;
  }

  return { valid: missing.length === 0, missing };
}

export default {
  executeAllTechniques,
  executeSelectedTechniques,
  executeSingleTechnique,
  getAvailableTechniques,
  checkTechniqueInputs,
};
