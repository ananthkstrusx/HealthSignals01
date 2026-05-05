/**
 * Checklist Engine
 * Assembles immutable validation checklist and generates plain-language explanation.
 * Supports both legacy ValidationOutput and new ArbitrationOutput assembly.
 */

import {
  ChecklistItem,
  ValidationStatus,
  ValidationOutput,
  ArbitrationOutput,
  ArbitrationDimensionResult,
  AGENT_VERSION,
} from './types';
import { statusFromScore } from './arbitrationAggregator';

const STATUS_LABELS: Record<ValidationStatus, string> = {
  validated: 'Physiology Consistent',
  reduced_confidence: 'Review Recommended',
  not_validated: 'Insufficient Confidence',
};

function buildExplanation(items: ChecklistItem[], overall: ValidationStatus): string {
  const failedItems = items.filter(i => i.status !== 'validated');
  
  if (overall === 'validated') {
    return 'All physiological dimensions have been evaluated and are consistent with the patient\'s clinical context. This estimation is supported by medication history, calibration data, and longitudinal trajectory.';
  }

  if (overall === 'reduced_confidence') {
    const reasons = failedItems.slice(0, 2).map(i => i.explanation).join(' Additionally, ');
    return `This estimation is provided with reduced confidence. ${reasons} Clinical context should be considered alongside these results.`;
  }

  // not_validated
  const hardFails = items.filter(i => i.status === 'not_validated');
  const reasons = hardFails.slice(0, 2).map(i => i.explanation).join(' ');
  return `This estimation could not be fully validated against the patient\'s clinical context. ${reasons} A follow-up assessment is advisable.`;
}

/**
 * Assemble ValidationOutput from individual checklist items (legacy path).
 * Enforces: explanation must be non-empty before returning.
 */
export function assembleValidationOutput(items: ChecklistItem[], scanId?: string): ValidationOutput {
  // Separate core dimensions from precision dimensions
  const coreItems = items.filter(i => !i.isPrecisionDimension);
  
  // Derive overall status from CORE items only (precision dims excluded)
  const coreStatuses = coreItems.map(i => i.status);
  let overall: ValidationStatus = 'validated';
  if (coreStatuses.includes('not_validated')) overall = 'not_validated';
  else if (coreStatuses.includes('reduced_confidence')) overall = 'reduced_confidence';

  const explanation = buildExplanation(coreItems, overall);

  // Enforce non-empty explanation
  if (!explanation || explanation.trim().length === 0) {
    throw new Error('[checklistEngine] Explanation must not be empty before logging validation.');
  }

  return {
    overallStatus: overall,
    checklist: items,
    explanation,
    agentVersion: AGENT_VERSION,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Map arbitration dimension results to legacy ChecklistItems with numeric scores.
 * score ≥ 0.75 → validated, 0.5–0.75 → reduced_confidence, < 0.5 → not_validated
 */
export function arbitrationResultsToChecklist(
  results: ArbitrationDimensionResult[]
): ChecklistItem[] {
  return results.map(r => ({
    dimension: r.dimension,
    status: statusFromScore(r.score),
    explanation: r.explanation,
    timestamp: r.timestamp,
    agentVersion: r.agentVersion,
    score: r.score,
  }));
}

export { STATUS_LABELS };
