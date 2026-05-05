/**
 * Calibration Evaluator — Dimension 3
 * Evaluates calibration staleness and medication-change impact
 */

import { CalibrationRecord, MedicationRecord, ChecklistItem, AGENT_VERSION } from './types';

const CALIBRATION_MAX_AGE_DAYS = 30;

function daysSince(dateStr: string): number {
  const date = new Date(dateStr);
  const now = new Date();
  return Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
}

function hasMedicationChangedSince(medications: MedicationRecord[], calibrationDate: string): boolean {
  const calDate = new Date(calibrationDate);
  return medications.some(med => {
    if (med.start_date && new Date(med.start_date) > calDate) return true;
    if (med.end_date && new Date(med.end_date) > calDate) return true;
    return false;
  });
}

export function evaluateCalibrationRelevance(
  calibrationHistory: CalibrationRecord[],
  medications: MedicationRecord[]
): ChecklistItem {
  const ts = new Date().toISOString();
  const base: Omit<ChecklistItem, 'status' | 'explanation'> = {
    dimension: 'Calibration Relevance',
    timestamp: ts,
    agentVersion: AGENT_VERSION,
  };

  if (calibrationHistory.length === 0) {
    return {
      ...base,
      status: 'reduced_confidence',
      explanation: 'No calibration records found; estimation is based on population-level reference values only.',
    };
  }

  // Find the most recent calibration
  const sorted = [...calibrationHistory].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const latest = sorted[0];
  const age = daysSince(latest.created_at);

  // UT-03: Calibration older than threshold
  if (age > CALIBRATION_MAX_AGE_DAYS) {
    return {
      ...base,
      status: 'reduced_confidence',
      explanation: `Calibration data is ${age} days old (threshold: ${CALIBRATION_MAX_AGE_DAYS} days); a recalibration is recommended for optimal accuracy.`,
    };
  }

  // UT-03: Medication changed after last calibration
  if (hasMedicationChangedSince(medications, latest.created_at)) {
    return {
      ...base,
      status: 'reduced_confidence',
      explanation: 'A medication change has occurred since the last calibration; physiological reference points may have shifted.',
    };
  }

  return {
    ...base,
    status: 'validated',
    explanation: `Calibration is current (${age} day${age === 1 ? '' : 's'} ago) and no medication changes detected since last calibration.`,
  };
}
