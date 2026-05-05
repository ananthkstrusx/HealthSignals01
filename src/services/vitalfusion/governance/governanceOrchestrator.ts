/**
 * Governance Orchestrator
 * 
 * Single entry point that enforces ALL governance rules across VitalFusion AI.
 * 
 * When data quality, context, or confidence is insufficient,
 * the correct behavior is non-execution, not estimation.
 * 
 * @version 1.0.0
 */

import {
  DomainType,
  PhysiologicalOutput,
  TimeWindow,
  QualityFlag,
  DomainSQI,
  createFixedTimeWindow,
  createNullOutput,
  validateContract,
} from './universalContract';

import { computeDomainSQI, validateDomainSQI, DomainInputs } from './domainSqiRegistry';
import { validateBounds, PHYSIOLOGICAL_BOUNDS } from './physiologicalBounds';
import { enforceLayer, ProcessingLayer, LayerEnforcementResult } from './layerEnforcer';
import { validateFeatureIntegrity, getFeature } from './featureRegistry';
import { canConsumeDomainOutput, filterDomainInputs, DomainOutput, createDomainOutput } from './domainIsolation';
import { validateRepeatability, enforceRepeatability, normalizeInputs } from './repeatabilityValidator';
import { executeConfidenceGate, applyConfidenceGating, ConfidenceGateResult } from './confidenceController';
import { createSilentOutput, SilenceReason, SilentOutput, logSilenceEvent } from './silenceHandler';

// ============================================================================
// GOVERNANCE CONTEXT
// ============================================================================

export interface GovernanceContext {
  domain: DomainType;
  layer: ProcessingLayer;
  timeWindow: TimeWindow;
  sqiResults: Record<DomainType, DomainSQI>;
  confidenceThresholds: Record<string, number>;
  upstreamOutputs?: DomainOutput[];
  enableRepeatabilityCheck?: boolean;
}

// ============================================================================
// GOVERNANCE RESULT
// ============================================================================

export interface GovernanceResult<T = Record<string, PhysiologicalOutput<any>>> {
  allowed: boolean;
  outputs: T;
  suppressedOutputs: Record<string, SilentOutput>;
  violations: GovernanceViolation[];
  auditLog: GovernanceAuditEntry[];
  sqiResult: DomainSQI;
  layerResult: LayerEnforcementResult;
  confidenceResults: Record<string, ConfidenceGateResult>;
}

export interface GovernanceViolation {
  type: 'sqi' | 'bounds' | 'layer' | 'isolation' | 'repeatability' | 'confidence' | 'contract';
  severity: 'error' | 'warning';
  message: string;
  parameter?: string;
  value?: any;
}

export interface GovernanceAuditEntry {
  timestamp: number;
  domain: DomainType;
  action: 'computed' | 'suppressed' | 'blocked' | 'failed';
  sqiScore: number;
  parameter?: string;
  confidenceScore?: number;
  boundsValidation: 'passed' | 'failed' | 'skipped';
  repeatabilityCheck: 'passed' | 'failed' | 'first_run' | 'skipped';
  silenceReason?: SilenceReason;
  processingTimeMs?: number;
}

// ============================================================================
// MASTER ORCHESTRATOR FUNCTIONS
// ============================================================================

/**
 * Execute a governed computation for a domain
 * 
 * This enforces ALL governance rules in order:
 * 1. Validate SQI for domain
 * 2. Validate time window is fixed
 * 3. Enforce layer separation
 * 4. Validate upstream domain isolation
 * 5. Execute computation
 * 6. Validate bounds
 * 7. Apply confidence gating
 * 8. Validate repeatability
 * 9. Validate output contract
 */
export function executeGovernedComputation<TInput, TOutput extends Record<string, any>>(
  domain: DomainType,
  inputs: TInput,
  computeFn: (inputs: TInput) => TOutput,
  context: GovernanceContext
): GovernanceResult<Record<string, PhysiologicalOutput<any>>> {
  const startTime = performance.now();
  const violations: GovernanceViolation[] = [];
  const auditLog: GovernanceAuditEntry[] = [];
  const suppressedOutputs: Record<string, SilentOutput> = {};

  // Step 1: Validate SQI for domain
  const sqiValidation = validateDomainSQI(domain, inputs as unknown as DomainInputs);
  
  if (!sqiValidation.sqiValid) {
    // SQI INVALID: domain_outputs = NULL, STOP
    const silenceReason: SilenceReason = 'sqi_invalid';
    
    violations.push({
      type: 'sqi',
      severity: 'error',
      message: `Domain SQI validation failed: ${sqiValidation.failureReasons.join(', ')}`,
    });

    auditLog.push({
      timestamp: Date.now(),
      domain,
      action: 'blocked',
      sqiScore: sqiValidation.sqiScore,
      boundsValidation: 'skipped',
      repeatabilityCheck: 'skipped',
      silenceReason,
      processingTimeMs: performance.now() - startTime,
    });

    // Return all NULL outputs
    const nullOutputs = createDomainNullOutputs(domain, silenceReason, context.timeWindow);
    
    return {
      allowed: false,
      outputs: {},
      suppressedOutputs: nullOutputs,
      violations,
      auditLog,
      sqiResult: sqiValidation.sqiResult,
      layerResult: { currentLayer: context.layer, requestedOperation: '', allowedOperations: [], violations: [], canProceed: false },
      confidenceResults: {},
    };
  }

  // Step 2: Validate time window is fixed
  if (!context.timeWindow.is_fixed) {
    violations.push({
      type: 'contract',
      severity: 'error',
      message: 'Time window must be fixed (no adaptive windows allowed)',
    });
  }

  // Step 3: Enforce layer separation
  const layerResult = enforceLayer(context.layer, 'compute', []);
  if (!layerResult.canProceed) {
    violations.push({
      type: 'layer',
      severity: 'error',
      message: `Layer violation: ${layerResult.violations.map(v => v.message).join(', ')}`,
    });
  }

  // Step 4: Validate upstream domain isolation
  if (context.upstreamOutputs && context.upstreamOutputs.length > 0) {
    const { allowed: allowedInputs, rejected } = filterDomainInputs(domain, context.upstreamOutputs);
    
    for (const { output, reason } of rejected) {
      violations.push({
        type: 'isolation',
        severity: 'warning',
        message: `Rejected upstream input ${output.domain}.${output.parameter}: ${reason}`,
        parameter: output.parameter,
      });
    }
  }

  // Check for blocking violations before computing
  const blockingViolations = violations.filter(v => v.severity === 'error');
  if (blockingViolations.length > 0) {
    auditLog.push({
      timestamp: Date.now(),
      domain,
      action: 'blocked',
      sqiScore: sqiValidation.sqiScore,
      boundsValidation: 'skipped',
      repeatabilityCheck: 'skipped',
      processingTimeMs: performance.now() - startTime,
    });

    const nullOutputs = createDomainNullOutputs(domain, 'domain_gate_failed', context.timeWindow);
    
    return {
      allowed: false,
      outputs: {},
      suppressedOutputs: nullOutputs,
      violations,
      auditLog,
      sqiResult: sqiValidation.sqiResult,
      layerResult,
      confidenceResults: {},
    };
  }

  // Step 5: Execute computation
  let rawOutputs: TOutput;
  try {
    rawOutputs = computeFn(inputs);
  } catch (error) {
    violations.push({
      type: 'contract',
      severity: 'error',
      message: `Computation failed: ${error}`,
    });

    auditLog.push({
      timestamp: Date.now(),
      domain,
      action: 'failed',
      sqiScore: sqiValidation.sqiScore,
      boundsValidation: 'skipped',
      repeatabilityCheck: 'skipped',
      processingTimeMs: performance.now() - startTime,
    });

    const nullOutputs = createDomainNullOutputs(domain, 'domain_gate_failed', context.timeWindow);
    
    return {
      allowed: false,
      outputs: {},
      suppressedOutputs: nullOutputs,
      violations,
      auditLog,
      sqiResult: sqiValidation.sqiResult,
      layerResult,
      confidenceResults: {},
    };
  }

  // Step 6: Validate bounds and convert to PhysiologicalOutput format
  const validatedOutputs: Record<string, PhysiologicalOutput<any>> = {};
  const confidenceResults: Record<string, ConfidenceGateResult> = {};

  for (const [parameter, rawValue] of Object.entries(rawOutputs)) {
    // Extract value and confidence from various possible formats
    let value: number | null = null;
    let confidence = 0.5;

    if (typeof rawValue === 'number') {
      value = rawValue;
    } else if (rawValue && typeof rawValue === 'object') {
      if ('value' in rawValue) value = rawValue.value;
      if ('confidence' in rawValue) confidence = rawValue.confidence;
      if ('confidence_score' in rawValue) confidence = rawValue.confidence_score;
    }

    // Validate bounds
    const boundsResult = validateBounds(domain, parameter, value, confidence, context.timeWindow);
    
    if (boundsResult.value === null && value !== null) {
      violations.push({
        type: 'bounds',
        severity: 'error',
        message: `Value out of physiological bounds for ${parameter}`,
        parameter,
        value,
      });

      suppressedOutputs[parameter] = createSilentOutput('out_of_bounds', context.timeWindow);
      logSilenceEvent(domain, parameter, 'out_of_bounds', { originalValue: value });
      
      auditLog.push({
        timestamp: Date.now(),
        domain,
        action: 'suppressed',
        sqiScore: sqiValidation.sqiScore,
        parameter,
        boundsValidation: 'failed',
        repeatabilityCheck: 'skipped',
        silenceReason: 'out_of_bounds',
      });

      continue;
    }

    // Step 7: Apply confidence gating
    const gateResult = executeConfidenceGate(domain, parameter, confidence);
    confidenceResults[parameter] = gateResult;

    if (!gateResult.passed) {
      violations.push({
        type: 'confidence',
        severity: 'warning',
        message: gateResult.message || `Confidence below threshold for ${parameter}`,
        parameter,
      });

      suppressedOutputs[parameter] = createSilentOutput('low_confidence', context.timeWindow);
      logSilenceEvent(domain, parameter, 'low_confidence', { confidence, threshold: gateResult.threshold });

      auditLog.push({
        timestamp: Date.now(),
        domain,
        action: 'suppressed',
        sqiScore: sqiValidation.sqiScore,
        parameter,
        confidenceScore: confidence,
        boundsValidation: 'passed',
        repeatabilityCheck: 'skipped',
        silenceReason: 'low_confidence',
      });

      continue;
    }

    // Step 8: Validate repeatability (if enabled)
    if (context.enableRepeatabilityCheck !== false) {
      const repeatResult = enforceRepeatability(domain, parameter, normalizeInputs(inputs), boundsResult.value);
      
      if (!repeatResult.valid) {
        violations.push({
          type: 'repeatability',
          severity: 'error',
          message: repeatResult.error || 'Repeatability violation',
          parameter,
        });

        suppressedOutputs[parameter] = createSilentOutput('repeatability_violation', context.timeWindow);
        logSilenceEvent(domain, parameter, 'repeatability_violation');

        auditLog.push({
          timestamp: Date.now(),
          domain,
          action: 'suppressed',
          sqiScore: sqiValidation.sqiScore,
          parameter,
          confidenceScore: confidence,
          boundsValidation: 'passed',
          repeatabilityCheck: 'failed',
          silenceReason: 'repeatability_violation',
        });

        continue;
      }
    }

    // Step 9: Create validated output with full contract
    const validatedOutput: PhysiologicalOutput<typeof boundsResult.value> = {
      value: boundsResult.value,
      confidence_score: confidence,
      source_type: boundsResult.source_type,
      time_window: context.timeWindow,
      quality_flag: 'valid',
    };

    // Validate contract
    const contractValidation = validateContract(validatedOutput);
    if (!contractValidation.isValid) {
      violations.push({
        type: 'contract',
        severity: 'error',
        message: `Contract violation: missing ${contractValidation.missingFields.join(', ')}`,
        parameter,
      });
      continue;
    }

    validatedOutputs[parameter] = validatedOutput;

    auditLog.push({
      timestamp: Date.now(),
      domain,
      action: 'computed',
      sqiScore: sqiValidation.sqiScore,
      parameter,
      confidenceScore: confidence,
      boundsValidation: 'passed',
      repeatabilityCheck: context.enableRepeatabilityCheck !== false ? 'passed' : 'skipped',
    });
  }

  const processingTimeMs = performance.now() - startTime;

  return {
    allowed: Object.keys(validatedOutputs).length > 0,
    outputs: validatedOutputs,
    suppressedOutputs,
    violations,
    auditLog,
    sqiResult: sqiValidation.sqiResult,
    layerResult,
    confidenceResults,
  };
}

/**
 * Create NULL outputs for all parameters in a domain
 */
function createDomainNullOutputs(
  domain: DomainType,
  reason: SilenceReason,
  timeWindow: TimeWindow
): Record<string, SilentOutput> {
  const domainBounds = PHYSIOLOGICAL_BOUNDS[domain];
  if (!domainBounds) return {};

  const outputs: Record<string, SilentOutput> = {};
  for (const parameter of Object.keys(domainBounds)) {
    outputs[parameter] = createSilentOutput(reason, timeWindow);
    logSilenceEvent(domain, parameter, reason);
  }

  return outputs;
}

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

/**
 * Quick check if a domain can proceed with computation
 */
export function canDomainProceed(domain: DomainType, inputs: DomainInputs): boolean {
  const sqiResult = validateDomainSQI(domain, inputs);
  return sqiResult.canProceed;
}

/**
 * Get all SQI results for all domains
 */
export function computeAllDomainSQI(inputs: DomainInputs): Record<DomainType, DomainSQI> {
  const results: Partial<Record<DomainType, DomainSQI>> = {};
  
  for (const domain of ['vitals', 'metabolic', 'electrolytes', 'renal', 'neuro', 'circadian'] as DomainType[]) {
    results[domain] = computeDomainSQI(domain, inputs);
  }
  
  return results as Record<DomainType, DomainSQI>;
}

/**
 * Create a governance context
 */
export function createGovernanceContext(
  domain: DomainType,
  scanDurationSeconds: number,
  sqiResults?: Record<DomainType, DomainSQI>
): GovernanceContext {
  return {
    domain,
    layer: ProcessingLayer.FEATURES,
    timeWindow: createFixedTimeWindow(Date.now(), scanDurationSeconds),
    sqiResults: sqiResults || {} as Record<DomainType, DomainSQI>,
    confidenceThresholds: {},
    enableRepeatabilityCheck: true,
  };
}

/**
 * Log governance result for audit trail
 */
export function logGovernanceResult(result: GovernanceResult): void {
  const summary = {
    allowed: result.allowed,
    outputCount: Object.keys(result.outputs).length,
    suppressedCount: Object.keys(result.suppressedOutputs).length,
    violationCount: result.violations.length,
    sqiScore: result.sqiResult.sqiScore,
    sqiValid: result.sqiResult.isValid,
  };

  console.info('[GovernanceOrchestrator] Result:', summary);

  if (result.violations.length > 0) {
    console.warn('[GovernanceOrchestrator] Violations:', result.violations);
  }
}
