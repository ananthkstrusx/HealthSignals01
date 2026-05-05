/**
 * COA Status Mapper
 * Maps the existing 3-state ValidationOutput to the PRD's 4-state COA governance model.
 *
 * validated         → APPROVED   (full view + export)
 * reduced_confidence → CONDITIONAL (view only, no export)
 * not_validated     → REJECTED   (blocked)
 * null / pending    → DEFERRED   (validating message)
 */

import type { ValidationOutput, ValidationStatus } from '../agent/types';
import type { COADecision, COAStatus } from './coaTypes';

const STATUS_MAP: Record<ValidationStatus, COAStatus> = {
  validated: 'APPROVED',
  reduced_confidence: 'CONDITIONAL',
  not_validated: 'REJECTED',
};

/**
 * Map a ValidationOutput (or null if pending) to a COADecision.
 */
export function mapValidationToCOA(
  output: ValidationOutput | null,
  isValidating: boolean
): COADecision {
  // Pending / timeout → DEFERRED
  if (!output || isValidating) {
    return {
      status: 'DEFERRED',
      timestamp: new Date().toISOString(),
      agentVersion: '',
      maskedSystems: [],
      explanation: 'Validating your physiological insights…',
    };
  }

  const status = STATUS_MAP[output.overallStatus];

  // Identify masked systems from failed checklist items
  const maskedSystems: string[] = [];
  for (const item of output.checklist) {
    if (item.isPrecisionDimension) continue;
    if (item.status === 'not_validated') {
      maskedSystems.push(item.dimension);
    }
  }

  return {
    status,
    timestamp: output.timestamp,
    agentVersion: output.agentVersion,
    maskedSystems,
    explanation: output.explanation,
  };
}

/** Convenience checks */
export function canView(status: COAStatus): boolean {
  return status === 'APPROVED' || status === 'CONDITIONAL';
}

export function canExport(status: COAStatus): boolean {
  return status === 'APPROVED';
}
