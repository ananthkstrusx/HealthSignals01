/**
 * Domain Isolation Guard
 * 
 * Enforces strict rules for cross-domain data consumption.
 * 
 * A domain may consume another domain's outputs ONLY if:
 *   - source_type == measured
 *   - confidence_score >= threshold
 *   - SQI == VALID
 * 
 * Otherwise: ignore upstream output
 * No inferred or low-confidence values may propagate.
 * 
 * @version 1.0.0
 */

import { DomainType, PhysiologicalOutput, SourceType, DomainSQI } from './universalContract';

// ============================================================================
// DOMAIN OUTPUT TYPE
// ============================================================================

export interface DomainOutput<T = number> {
  domain: DomainType;
  parameter: string;
  value: T | null;
  source_type: SourceType;
  confidence_score: number;
  sqiValid: boolean;
}

export interface ConsumptionResult {
  allowed: boolean;
  reason: string;
  consumedValue: any | null;
}

// ============================================================================
// CONFIDENCE THRESHOLDS FOR CROSS-DOMAIN CONSUMPTION
// ============================================================================

/**
 * Minimum confidence required to consume data from another domain
 * Higher thresholds for more critical dependencies
 */
export const CROSS_DOMAIN_CONFIDENCE_THRESHOLDS: Record<DomainType, Record<DomainType, number>> = {
  vitals: {
    vitals: 0.7,      // Internal consumption
    metabolic: 0.85,  // Metabolic needs high-quality vitals
    electrolytes: 0.85,
    renal: 0.85,
    neuro: 0.8,
    circadian: 0.75,
  },
  metabolic: {
    vitals: 0.8,
    metabolic: 0.7,
    electrolytes: 0.85,
    renal: 0.85,
    neuro: 0.8,
    circadian: 0.75,
  },
  electrolytes: {
    vitals: 0.8,
    metabolic: 0.85,
    electrolytes: 0.7,
    renal: 0.8,
    neuro: 0.8,
    circadian: 0.75,
  },
  renal: {
    vitals: 0.8,
    metabolic: 0.85,
    electrolytes: 0.85,
    renal: 0.7,
    neuro: 0.8,
    circadian: 0.75,
  },
  neuro: {
    vitals: 0.8,       // Neuro heavily depends on vitals
    metabolic: 0.8,
    electrolytes: 0.8,
    renal: 0.8,
    neuro: 0.7,
    circadian: 0.8,    // Circadian strongly affects neuro
  },
  circadian: {
    vitals: 0.75,
    metabolic: 0.75,
    electrolytes: 0.75,
    renal: 0.75,
    neuro: 0.8,
    circadian: 0.7,
  },
};

// ============================================================================
// DOMAIN DEPENDENCY MAP
// ============================================================================

/**
 * Defines which domains can consume from which other domains
 * and what parameters they typically need
 */
export const DOMAIN_DEPENDENCIES: Record<DomainType, {
  canConsumeFrom: DomainType[];
  requiredParameters: Partial<Record<DomainType, string[]>>;
}> = {
  vitals: {
    canConsumeFrom: [],  // Vitals is foundational, no upstream dependencies
    requiredParameters: {},
  },
  metabolic: {
    canConsumeFrom: ['vitals'],
    requiredParameters: {
      vitals: ['hr', 'hrv_rmssd'],
    },
  },
  electrolytes: {
    canConsumeFrom: ['vitals', 'metabolic'],
    requiredParameters: {
      vitals: ['hr'],
      metabolic: ['glucose'],
    },
  },
  renal: {
    canConsumeFrom: ['vitals', 'metabolic', 'electrolytes'],
    requiredParameters: {
      vitals: ['hr', 'sbp', 'dbp'],
      metabolic: ['glucose'],
      electrolytes: ['sodium', 'potassium'],
    },
  },
  neuro: {
    canConsumeFrom: ['vitals', 'circadian'],
    requiredParameters: {
      vitals: ['hr', 'hrv_rmssd'],
      circadian: ['stability_index'],
    },
  },
  circadian: {
    canConsumeFrom: ['vitals'],
    requiredParameters: {
      vitals: ['hr'],
    },
  },
};

// ============================================================================
// ISOLATION GUARD FUNCTIONS
// ============================================================================

/**
 * Check if a consumer domain can consume output from a producer domain
 * 
 * Rules:
 *   - source_type must be 'measured'
 *   - confidence_score >= threshold
 *   - SQI must be valid
 */
export function canConsumeDomainOutput(
  consumerDomain: DomainType,
  producerOutput: DomainOutput,
  customThreshold?: number
): ConsumptionResult {
  const producerDomain = producerOutput.domain;
  
  // Check if consumption is allowed between these domains
  const dependencies = DOMAIN_DEPENDENCIES[consumerDomain];
  if (!dependencies.canConsumeFrom.includes(producerDomain)) {
    return {
      allowed: false,
      reason: `${consumerDomain} cannot consume from ${producerDomain} (not in allowed sources)`,
      consumedValue: null,
    };
  }

  // Rule 1: source_type must be 'measured'
  if (producerOutput.source_type !== 'measured') {
    return {
      allowed: false,
      reason: `Cannot consume ${producerOutput.source_type} data (only 'measured' allowed)`,
      consumedValue: null,
    };
  }

  // Rule 2: SQI must be valid
  if (!producerOutput.sqiValid) {
    return {
      allowed: false,
      reason: `SQI invalid for ${producerDomain}.${producerOutput.parameter}`,
      consumedValue: null,
    };
  }

  // Rule 3: confidence_score >= threshold
  const threshold = customThreshold ?? 
    CROSS_DOMAIN_CONFIDENCE_THRESHOLDS[producerDomain]?.[consumerDomain] ?? 0.8;
  
  if (producerOutput.confidence_score < threshold) {
    return {
      allowed: false,
      reason: `Confidence ${producerOutput.confidence_score.toFixed(2)} < threshold ${threshold} for ${producerDomain}.${producerOutput.parameter}`,
      consumedValue: null,
    };
  }

  // All checks passed
  return {
    allowed: true,
    reason: 'All isolation requirements met',
    consumedValue: producerOutput.value,
  };
}

/**
 * Filter a list of domain outputs, keeping only those that can be consumed
 */
export function filterDomainInputs(
  consumerDomain: DomainType,
  inputs: DomainOutput[]
): {
  allowed: DomainOutput[];
  rejected: { output: DomainOutput; reason: string }[];
} {
  const allowed: DomainOutput[] = [];
  const rejected: { output: DomainOutput; reason: string }[] = [];

  for (const input of inputs) {
    const result = canConsumeDomainOutput(consumerDomain, input);
    if (result.allowed) {
      allowed.push(input);
    } else {
      rejected.push({ output: input, reason: result.reason });
    }
  }

  return { allowed, rejected };
}

/**
 * Validate that all required parameters from upstream domains are available
 */
export function validateRequiredUpstreamInputs(
  consumerDomain: DomainType,
  availableInputs: DomainOutput[]
): {
  hasAllRequired: boolean;
  missingParameters: { domain: DomainType; parameter: string }[];
} {
  const dependencies = DOMAIN_DEPENDENCIES[consumerDomain];
  const missingParameters: { domain: DomainType; parameter: string }[] = [];

  for (const [domain, parameters] of Object.entries(dependencies.requiredParameters)) {
    for (const param of parameters) {
      const found = availableInputs.find(
        input => input.domain === domain && 
                 input.parameter === param &&
                 input.value !== null
      );
      if (!found) {
        missingParameters.push({ domain: domain as DomainType, parameter: param });
      }
    }
  }

  return {
    hasAllRequired: missingParameters.length === 0,
    missingParameters,
  };
}

/**
 * Create a domain output from a physiological output
 */
export function createDomainOutput<T>(
  domain: DomainType,
  parameter: string,
  output: PhysiologicalOutput<T>,
  sqiValid: boolean
): DomainOutput<T> {
  return {
    domain,
    parameter,
    value: output.value,
    source_type: output.source_type,
    confidence_score: output.confidence_score,
    sqiValid,
  };
}

/**
 * Check if domain A can influence domain B
 */
export function canInfluence(producerDomain: DomainType, consumerDomain: DomainType): boolean {
  const dependencies = DOMAIN_DEPENDENCIES[consumerDomain];
  return dependencies.canConsumeFrom.includes(producerDomain);
}

/**
 * Get all domains that depend on a given domain
 */
export function getDependentDomains(domain: DomainType): DomainType[] {
  const dependents: DomainType[] = [];
  
  for (const [consumer, deps] of Object.entries(DOMAIN_DEPENDENCIES)) {
    if (deps.canConsumeFrom.includes(domain)) {
      dependents.push(consumer as DomainType);
    }
  }
  
  return dependents;
}
