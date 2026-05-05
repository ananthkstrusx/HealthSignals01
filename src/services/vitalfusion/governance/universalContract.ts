/**
 * Universal Physiological Contract
 * 
 * Every VitalFusion AI output MUST conform to this contract.
 * This is the governing structure for all domain outputs.
 * 
 * @version 1.0.0
 */

// ============================================================================
// CORE TYPES
// ============================================================================

export interface TimeWindow {
  start_ms: number;
  end_ms: number;
  duration_seconds: number;
  is_fixed: boolean;  // Must ALWAYS be true - no adaptive windows
}

export type QualityFlag = 
  | 'valid' 
  | 'suppressed' 
  | 'out_of_bounds' 
  | 'low_confidence' 
  | 'insufficient_signal' 
  | 'domain_gate_failed'
  | 'missing_inputs'
  | 'repeatability_violation';

export type SourceType = 'measured' | 'derived' | 'contextual';

/**
 * Universal Physiological Output Contract
 * 
 * EVERY output from EVERY domain MUST include ALL of these fields.
 * If any field is missing or invalid: output = NULL, STOP
 */
export interface PhysiologicalOutput<T = number> {
  value: T | null;
  confidence_score: number;           // 0-1, not decorative - controls execution
  source_type: SourceType;
  time_window: TimeWindow;
  quality_flag: QualityFlag;
}

/**
 * Extended output with metadata for debugging/audit
 */
export interface PhysiologicalOutputWithMeta<T = number> extends PhysiologicalOutput<T> {
  parameter_name: string;
  domain: string;
  unit: string;
  computed_at: number;
  version: string;
}

// ============================================================================
// DOMAIN SQI TYPES
// ============================================================================

export interface DomainSQI {
  domain: DomainType;
  sqiScore: number;                   // 0-100
  isValid: boolean;
  validationCriteria: string[];
  failedCriteria: string[];
  computed_at: number;
}

export type DomainType = 
  | 'vitals' 
  | 'metabolic' 
  | 'electrolytes' 
  | 'renal' 
  | 'neuro' 
  | 'circadian';

export const ALL_DOMAINS: DomainType[] = [
  'vitals',
  'metabolic',
  'electrolytes',
  'renal',
  'neuro',
  'circadian'
];

// ============================================================================
// VALIDATION FUNCTIONS
// ============================================================================

/**
 * Validate that an output conforms to the Universal Contract
 * 
 * If ANY field is missing or invalid: return false
 * No exceptions. No partial outputs.
 */
export function validateContract<T>(output: Partial<PhysiologicalOutput<T>>): {
  isValid: boolean;
  missingFields: string[];
  invalidFields: string[];
} {
  const missingFields: string[] = [];
  const invalidFields: string[] = [];

  // Check required fields exist
  if (output.value === undefined) missingFields.push('value');
  if (output.confidence_score === undefined) missingFields.push('confidence_score');
  if (output.source_type === undefined) missingFields.push('source_type');
  if (output.time_window === undefined) missingFields.push('time_window');
  if (output.quality_flag === undefined) missingFields.push('quality_flag');

  // Validate field values
  if (output.confidence_score !== undefined) {
    if (output.confidence_score < 0 || output.confidence_score > 1) {
      invalidFields.push('confidence_score (must be 0-1)');
    }
  }

  if (output.source_type !== undefined) {
    if (!['measured', 'derived', 'contextual'].includes(output.source_type)) {
      invalidFields.push('source_type (must be measured|derived|contextual)');
    }
  }

  if (output.time_window !== undefined) {
    const tw = output.time_window;
    if (tw.is_fixed !== true) {
      invalidFields.push('time_window.is_fixed (must be true)');
    }
    if (tw.duration_seconds <= 0) {
      invalidFields.push('time_window.duration_seconds (must be > 0)');
    }
    if (tw.end_ms <= tw.start_ms) {
      invalidFields.push('time_window (end_ms must be > start_ms)');
    }
  }

  const isValid = missingFields.length === 0 && invalidFields.length === 0;

  return { isValid, missingFields, invalidFields };
}

/**
 * Create a valid TimeWindow with fixed duration
 * No adaptive windows allowed
 */
export function createFixedTimeWindow(
  startMs: number,
  durationSeconds: number
): TimeWindow {
  return {
    start_ms: startMs,
    end_ms: startMs + (durationSeconds * 1000),
    duration_seconds: durationSeconds,
    is_fixed: true  // Always true - no adaptive windows
  };
}

/**
 * Create a compliant output
 */
export function createOutput<T>(
  value: T | null,
  confidence: number,
  sourceType: SourceType,
  timeWindow: TimeWindow,
  qualityFlag: QualityFlag
): PhysiologicalOutput<T> {
  return {
    value,
    confidence_score: Math.max(0, Math.min(1, confidence)),
    source_type: sourceType,
    time_window: timeWindow,
    quality_flag: qualityFlag
  };
}

/**
 * Create a NULL output with appropriate quality flag
 * Used when computation must be suppressed
 */
export function createNullOutput<T = null>(
  qualityFlag: QualityFlag,
  timeWindow: TimeWindow
): PhysiologicalOutput<T> {
  return {
    value: null,
    confidence_score: 0,
    source_type: 'contextual',
    time_window: timeWindow,
    quality_flag: qualityFlag
  };
}
