/**
 * Confidence Execution Controller
 * 
 * Confidence is not decorative.
 * 
 * IF confidence_score < threshold:
 *   - output must not be displayed
 *   - output must not be consumed downstream
 * 
 * @version 1.0.0
 */

import { DomainType, PhysiologicalOutput, QualityFlag } from './universalContract';

// ============================================================================
// CONFIDENCE THRESHOLDS
// ============================================================================

export interface ConfidenceGate {
  domain: DomainType;
  parameter: string;
  threshold: number;
  action: 'suppress' | 'block_downstream' | 'warn';
}

/**
 * Domain-specific confidence thresholds
 * Values below threshold are suppressed or blocked
 */
export const CONFIDENCE_THRESHOLDS: Record<DomainType, Record<string, number>> = {
  vitals: {
    hr: 0.75,
    hrv_rmssd: 0.70,
    spo2: 0.80,
    rr: 0.70,
    sbp: 0.75,
    dbp: 0.75,
    hydration: 0.65,
  },
  metabolic: {
    glucose: 0.70,
    hba1c: 0.65,
    total_cholesterol: 0.65,
    triglycerides: 0.65,
    hdl: 0.60,
    ldl: 0.65,
  },
  electrolytes: {
    sodium: 0.70,
    potassium: 0.75,  // Higher threshold due to clinical importance
    chloride: 0.65,
    calcium: 0.70,
    magnesium: 0.65,
  },
  renal: {
    creatinine: 0.70,
    urea: 0.65,
    egfr: 0.70,
    albumin: 0.65,
  },
  neuro: {
    stress_score: 0.65,
    fatigue_score: 0.60,
    cognitive_load: 0.60,
    attention_score: 0.60,
  },
  circadian: {
    stability_index: 0.60,
    sleep_debt: 0.55,
    phase_shift: 0.60,
  },
};

/**
 * Default threshold when parameter not specified
 */
const DEFAULT_THRESHOLD = 0.65;

// ============================================================================
// CONFIDENCE GATE EXECUTION
// ============================================================================

export interface ConfidenceGateResult {
  passed: boolean;
  shouldDisplay: boolean;
  shouldPropagate: boolean;
  threshold: number;
  confidence: number;
  message?: string;
}

/**
 * Execute confidence gate for a specific parameter
 */
export function executeConfidenceGate(
  domain: DomainType,
  parameter: string,
  confidence: number
): ConfidenceGateResult {
  const threshold = CONFIDENCE_THRESHOLDS[domain]?.[parameter] ?? DEFAULT_THRESHOLD;
  const passed = confidence >= threshold;
  
  return {
    passed,
    shouldDisplay: passed,
    shouldPropagate: passed,
    threshold,
    confidence,
    message: passed 
      ? undefined 
      : `Confidence ${(confidence * 100).toFixed(1)}% below threshold ${(threshold * 100).toFixed(1)}%`,
  };
}

/**
 * Apply confidence gating to a map of outputs
 * Returns modified outputs with suppressed values set to null
 */
export function applyConfidenceGating(
  domain: DomainType,
  outputs: Record<string, PhysiologicalOutput<any>>
): {
  gatedOutputs: Record<string, PhysiologicalOutput<any>>;
  suppressedParameters: string[];
  gateResults: Record<string, ConfidenceGateResult>;
} {
  const gatedOutputs: Record<string, PhysiologicalOutput<any>> = {};
  const suppressedParameters: string[] = [];
  const gateResults: Record<string, ConfidenceGateResult> = {};
  
  for (const [parameter, output] of Object.entries(outputs)) {
    const gateResult = executeConfidenceGate(domain, parameter, output.confidence_score);
    gateResults[parameter] = gateResult;
    
    if (!gateResult.passed) {
      // Suppress the output
      suppressedParameters.push(parameter);
      gatedOutputs[parameter] = {
        ...output,
        value: null,
        quality_flag: 'low_confidence' as QualityFlag,
      };
    } else {
      gatedOutputs[parameter] = output;
    }
  }
  
  return {
    gatedOutputs,
    suppressedParameters,
    gateResults,
  };
}

/**
 * Get threshold for a parameter
 */
export function getConfidenceThreshold(domain: DomainType, parameter: string): number {
  return CONFIDENCE_THRESHOLDS[domain]?.[parameter] ?? DEFAULT_THRESHOLD;
}

/**
 * Check if a confidence value is acceptable for display
 */
export function isDisplayable(
  domain: DomainType,
  parameter: string,
  confidence: number
): boolean {
  return executeConfidenceGate(domain, parameter, confidence).shouldDisplay;
}

/**
 * Check if a confidence value allows downstream propagation
 */
export function canPropagate(
  domain: DomainType,
  parameter: string,
  confidence: number
): boolean {
  return executeConfidenceGate(domain, parameter, confidence).shouldPropagate;
}

/**
 * Get all parameters that pass confidence gating
 */
export function getPassingParameters(
  domain: DomainType,
  confidences: Record<string, number>
): string[] {
  return Object.entries(confidences)
    .filter(([param, conf]) => executeConfidenceGate(domain, param, conf).passed)
    .map(([param]) => param);
}

/**
 * Calculate aggregate confidence for a domain
 */
export function calculateDomainConfidence(
  domain: DomainType,
  outputs: Record<string, PhysiologicalOutput<any>>
): {
  aggregateConfidence: number;
  passingCount: number;
  totalCount: number;
  weightedConfidence: number;
} {
  const entries = Object.entries(outputs);
  if (entries.length === 0) {
    return {
      aggregateConfidence: 0,
      passingCount: 0,
      totalCount: 0,
      weightedConfidence: 0,
    };
  }
  
  let totalConfidence = 0;
  let passingCount = 0;
  let weightedSum = 0;
  let weightSum = 0;
  
  for (const [parameter, output] of entries) {
    totalConfidence += output.confidence_score;
    
    const gateResult = executeConfidenceGate(domain, parameter, output.confidence_score);
    if (gateResult.passed) {
      passingCount++;
    }
    
    // Weight by threshold (higher threshold = more important)
    const weight = gateResult.threshold;
    weightedSum += output.confidence_score * weight;
    weightSum += weight;
  }
  
  return {
    aggregateConfidence: totalConfidence / entries.length,
    passingCount,
    totalCount: entries.length,
    weightedConfidence: weightSum > 0 ? weightedSum / weightSum : 0,
  };
}

/**
 * Create a confidence-aware output wrapper
 */
export function createConfidenceAwareOutput<T>(
  domain: DomainType,
  parameter: string,
  value: T | null,
  confidence: number,
  output: PhysiologicalOutput<T>
): PhysiologicalOutput<T> {
  const gateResult = executeConfidenceGate(domain, parameter, confidence);
  
  if (!gateResult.passed) {
    return {
      ...output,
      value: null,
      confidence_score: confidence,
      quality_flag: 'low_confidence',
    };
  }
  
  return {
    ...output,
    value,
    confidence_score: confidence,
  };
}
