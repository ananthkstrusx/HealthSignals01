/**
 * Silence Output Handler
 * 
 * Explicit support for "Unavailable" as a valid output.
 * 
 * The platform must explicitly support:
 *   "Unavailable — insufficient signal quality"
 * 
 * Missing output is preferred over incorrect output.
 * 
 * @version 1.0.0
 */

import { 
  PhysiologicalOutput, 
  QualityFlag, 
  TimeWindow, 
  createNullOutput,
  DomainType 
} from './universalContract';

// ============================================================================
// SILENCE REASON TYPES
// ============================================================================

export type SilenceReason = 
  | 'insufficient_signal_quality'
  | 'low_confidence'
  | 'sqi_invalid'
  | 'out_of_bounds'
  | 'domain_gate_failed'
  | 'missing_inputs'
  | 'repeatability_violation'
  | 'time_window_invalid'
  | 'calibration_required'
  | 'motion_artifact'
  | 'duration_insufficient';

// ============================================================================
// SILENT OUTPUT TYPE
// ============================================================================

export interface SilentOutput<T = null> extends PhysiologicalOutput<T> {
  value: null;
  confidence_score: 0;
  source_type: 'contextual';
  quality_flag: QualityFlag;
  silence_reason: SilenceReason;
  user_message: string;
  technical_details?: string;
}

// ============================================================================
// USER-FACING MESSAGES
// ============================================================================

/**
 * User-facing messages for each silence reason
 * These are displayed to users when values are suppressed
 */
export const SILENCE_MESSAGES: Record<SilenceReason, string> = {
  insufficient_signal_quality: "Unavailable — insufficient signal quality",
  low_confidence: "Unavailable — confidence below threshold",
  sqi_invalid: "Unavailable — signal quality validation failed",
  out_of_bounds: "Unavailable — value outside physiological range",
  domain_gate_failed: "Unavailable — domain prerequisites not met",
  missing_inputs: "Unavailable — required inputs missing",
  repeatability_violation: "Unavailable — system consistency check failed",
  time_window_invalid: "Unavailable — time window requirements not met",
  calibration_required: "Unavailable — calibration required",
  motion_artifact: "Unavailable — excessive motion detected",
  duration_insufficient: "Unavailable — scan duration too short",
};

/**
 * Technical details for each silence reason (for debugging/audit)
 */
export const SILENCE_TECHNICAL_DETAILS: Record<SilenceReason, string> = {
  insufficient_signal_quality: "SNR, peak regularity, or AC component failed validation",
  low_confidence: "Output confidence score below domain threshold",
  sqi_invalid: "Domain SQI score below minimum required threshold",
  out_of_bounds: "Computed value exceeds hard physiological bounds",
  domain_gate_failed: "Upstream domain outputs failed isolation checks",
  missing_inputs: "One or more required input parameters are null or missing",
  repeatability_violation: "Same inputs produced different outputs",
  time_window_invalid: "Time window is not fixed or duration is invalid",
  calibration_required: "L1/L2/L3 calibration required but not available",
  motion_artifact: "Motion index exceeds acceptable threshold",
  duration_insufficient: "Signal duration below minimum required for this domain",
};

// ============================================================================
// QUALITY FLAG MAPPING
// ============================================================================

/**
 * Map silence reasons to quality flags
 */
export const REASON_TO_FLAG: Record<SilenceReason, QualityFlag> = {
  insufficient_signal_quality: 'insufficient_signal',
  low_confidence: 'low_confidence',
  sqi_invalid: 'domain_gate_failed',
  out_of_bounds: 'out_of_bounds',
  domain_gate_failed: 'domain_gate_failed',
  missing_inputs: 'missing_inputs',
  repeatability_violation: 'suppressed',
  time_window_invalid: 'suppressed',
  calibration_required: 'domain_gate_failed',
  motion_artifact: 'insufficient_signal',
  duration_insufficient: 'insufficient_signal',
};

// ============================================================================
// SILENT OUTPUT CREATION
// ============================================================================

/**
 * Create a standardized silent output
 * 
 * @param reason - Why the output is being suppressed
 * @param timeWindow - The time window for this output
 * @returns A properly formatted silent output
 */
export function createSilentOutput(
  reason: SilenceReason,
  timeWindow: TimeWindow
): SilentOutput {
  return {
    value: null,
    confidence_score: 0,
    source_type: 'contextual',
    time_window: timeWindow,
    quality_flag: REASON_TO_FLAG[reason],
    silence_reason: reason,
    user_message: SILENCE_MESSAGES[reason],
    technical_details: SILENCE_TECHNICAL_DETAILS[reason],
  };
}

/**
 * Create a batch of silent outputs for multiple parameters
 */
export function createSilentOutputBatch(
  parameters: string[],
  reason: SilenceReason,
  timeWindow: TimeWindow
): Record<string, SilentOutput> {
  const outputs: Record<string, SilentOutput> = {};
  
  for (const param of parameters) {
    outputs[param] = createSilentOutput(reason, timeWindow);
  }
  
  return outputs;
}

/**
 * Create silent outputs for an entire domain
 */
export function createDomainSilentOutput(
  domain: DomainType,
  parameters: string[],
  reason: SilenceReason,
  timeWindow: TimeWindow
): {
  outputs: Record<string, SilentOutput>;
  domain: DomainType;
  reason: SilenceReason;
  message: string;
} {
  return {
    outputs: createSilentOutputBatch(parameters, reason, timeWindow),
    domain,
    reason,
    message: SILENCE_MESSAGES[reason],
  };
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Check if an output is silent (value is null)
 */
export function isSilentOutput(output: PhysiologicalOutput<any>): boolean {
  return output.value === null;
}

/**
 * Check if an output has a specific silence reason
 */
export function hasSilenceReason(
  output: PhysiologicalOutput<any>,
  reason: SilenceReason
): boolean {
  return (output as SilentOutput).silence_reason === reason;
}

/**
 * Get the user message for a silent output
 */
export function getSilenceMessage(output: PhysiologicalOutput<any>): string | null {
  if (!isSilentOutput(output)) return null;
  return (output as SilentOutput).user_message ?? SILENCE_MESSAGES.insufficient_signal_quality;
}

/**
 * Get the technical details for a silent output
 */
export function getSilenceTechnicalDetails(output: PhysiologicalOutput<any>): string | null {
  if (!isSilentOutput(output)) return null;
  return (output as SilentOutput).technical_details ?? null;
}

/**
 * Convert any quality flag to appropriate silence output
 */
export function flagToSilentOutput(
  qualityFlag: QualityFlag,
  timeWindow: TimeWindow
): SilentOutput {
  // Map quality flags back to silence reasons
  const flagToReason: Partial<Record<QualityFlag, SilenceReason>> = {
    'insufficient_signal': 'insufficient_signal_quality',
    'low_confidence': 'low_confidence',
    'out_of_bounds': 'out_of_bounds',
    'domain_gate_failed': 'domain_gate_failed',
    'missing_inputs': 'missing_inputs',
    'suppressed': 'sqi_invalid',
  };
  
  const reason = flagToReason[qualityFlag] ?? 'insufficient_signal_quality';
  return createSilentOutput(reason, timeWindow);
}

/**
 * Count silent outputs in a collection
 */
export function countSilentOutputs(
  outputs: Record<string, PhysiologicalOutput<any>>
): {
  total: number;
  silent: number;
  valid: number;
  silentByReason: Record<SilenceReason, number>;
} {
  const silentByReason: Record<string, number> = {};
  let silent = 0;
  let valid = 0;
  
  for (const output of Object.values(outputs)) {
    if (isSilentOutput(output)) {
      silent++;
      const reason = (output as SilentOutput).silence_reason ?? 'insufficient_signal_quality';
      silentByReason[reason] = (silentByReason[reason] ?? 0) + 1;
    } else {
      valid++;
    }
  }
  
  return {
    total: Object.keys(outputs).length,
    silent,
    valid,
    silentByReason: silentByReason as Record<SilenceReason, number>,
  };
}

/**
 * Log silence event for audit trail
 */
export function logSilenceEvent(
  domain: DomainType,
  parameter: string,
  reason: SilenceReason,
  context?: Record<string, any>
): void {
  console.info(`[SilenceHandler] ${domain}.${parameter} suppressed: ${SILENCE_MESSAGES[reason]}`, {
    domain,
    parameter,
    reason,
    technicalDetails: SILENCE_TECHNICAL_DETAILS[reason],
    ...context,
  });
}
