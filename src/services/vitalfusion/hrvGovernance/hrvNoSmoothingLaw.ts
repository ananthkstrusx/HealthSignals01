/**
 * B5: HRV No-Smoothing Law (Explicit)
 * id: spectrasense.hrv.no_smoothing
 * role: system
 * applies_to: [HRV]
 * 
 * Rule:
 *   forbid:
 *     - temporal_smoothing
 *     - short_window_averaging
 *     - interpolation
 * 
 * log_reason: hrv_smoothing_forbidden
 * 
 * Rationale:
 * HRV metrics are computed from the variance/variability of inter-beat intervals.
 * Any smoothing, averaging, or interpolation DESTROYS the very signal we're trying
 * to measure. Unlike HR which benefits from noise reduction, HRV IS the "noise"
 * (the beat-to-beat variation).
 */

export const HRV_NO_SMOOTHING_LAW = {
  id: 'spectrasense.hrv.no_smoothing',
  role: 'system' as const,
  applies_to: ['HRV'] as const,
  
  forbiddenOperations: [
    'temporal_smoothing',
    'short_window_averaging',
    'interpolation',
    'ema_filtering',
    'moving_average',
    'kalman_smoothing',
    'low_pass_filter'
  ] as const,
  
  logReason: 'hrv_smoothing_forbidden',
  
  statement: `
    HRV metrics quantify beat-to-beat variability.
    Smoothing operations destroy this variability signal.
    HRV must be computed from raw, unsmoothed IBI sequences only.
    This law is non-negotiable and applies to all HRV metric computations.
  `
};

export type ForbiddenHRVOperation = typeof HRV_NO_SMOOTHING_LAW.forbiddenOperations[number];

/**
 * Check if an operation is forbidden for HRV computation
 */
export function isForbiddenHRVOperation(operation: string): boolean {
  return HRV_NO_SMOOTHING_LAW.forbiddenOperations.includes(operation as ForbiddenHRVOperation);
}

/**
 * Validate that an HRV computation pipeline doesn't include forbidden operations
 */
export function validateHRVPipelineNoSmoothing(
  pipelineSteps: string[]
): {
  passed: boolean;
  violations: string[];
  reason: string;
  logReason: string;
} {
  const violations: string[] = [];
  
  for (const step of pipelineSteps) {
    if (isForbiddenHRVOperation(step)) {
      violations.push(step);
    }
  }
  
  const passed = violations.length === 0;
  
  const reason = passed
    ? 'hrv_pipeline_no_smoothing_valid'
    : `hrv_pipeline_contains_forbidden_operations_[${violations.join(',')}]`;
  
  if (!passed) {
    console.log(`🚫 [B5_HRV_NO_SMOOTHING] Pipeline violation: ${violations.join(', ')}`);
  }
  
  return {
    passed,
    violations,
    reason,
    logReason: passed ? 'hrv_no_smoothing_valid' : HRV_NO_SMOOTHING_LAW.logReason
  };
}

/**
 * Get HRV smoothing law documentation
 */
export function getHRVNoSmoothingLawDoc(): string {
  return `
B5: HRV No-Smoothing Law
========================
ID: ${HRV_NO_SMOOTHING_LAW.id}

FORBIDDEN OPERATIONS:
${HRV_NO_SMOOTHING_LAW.forbiddenOperations.map(op => `  - ${op}`).join('\n')}

STATEMENT:
${HRV_NO_SMOOTHING_LAW.statement}

ENFORCEMENT:
Any HRV computation pipeline must pass validateHRVPipelineNoSmoothing() before 
producing output. Violations result in HRV suppression.
  `.trim();
}
