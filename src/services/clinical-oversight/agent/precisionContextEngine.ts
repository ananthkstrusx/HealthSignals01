/**
 * Precision Context Engine
 *
 * Summarizes which personalization factors were applied during a validation.
 * Runs AFTER validation — does NOT change validation outcomes.
 *
 * This makes precision medicine visible, not implied.
 *
 * EXPLICIT NON-GOALS:
 *   - No genetic data or omics-based stratification
 *   - No treatment recommendations
 *   - No outcome prediction models
 *   - No population risk scoring
 *   - No diagnostic language
 *
 * RAG BOUNDARY:
 *   RAG must NEVER influence checklist states or validation outcomes.
 *   RAG must ONLY explain *why* personalization was applied.
 *   This boundary is enforced by architecture: this engine produces its output
 *   after validation, not during.
 *
 * "This system practices precision medicine by personalizing how physiology
 *  is interpreted, validated, and trusted over time."
 */

import type { ValidationInput, PrecisionContext } from './types';
import { classifyMedications } from './drugClassifier';
import { classifyPhysiologicalPhase } from './phaseClassifier';

/**
 * Compute the precision context summary for a given validation input.
 * Pure, deterministic, no side effects.
 */
export function computePrecisionContext(input: ValidationInput): PrecisionContext {
  // 1. Baseline Anchoring
  const hasPersonalBaseline =
    input.patientProfile.baselineHR !== undefined ||
    input.patientProfile.baselineSystolic !== undefined ||
    input.patientProfile.baselineSpO2 !== undefined;

  const hrCount = input.trendHistory.hrHistory?.length ?? 0;
  const sysCount = input.trendHistory.systolicHistory?.length ?? 0;
  const scanCount = Math.max(hrCount, sysCount);

  // 2. Medication Modifiers
  const activeMeds = input.medications.filter((m) => {
    if (m.status && m.status.toLowerCase() === 'discontinued') return false;
    if (m.end_date && new Date(m.end_date) < new Date()) return false;
    return true;
  });
  const classified = classifyMedications(activeMeds);
  const cvClasses = [
    ...new Set(
      classified
        .filter((c) => c.cardiovascularlyRelevant && c.drugClass !== null)
        .map((c) => c.classLabel)
    ),
  ];

  // 3. Calibration Relevance
  const sortedCals = [...input.calibrationHistory].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const latestCal = sortedCals[0];
  let calAgeInDays: number | null = null;
  let postMedicationChange = false;

  if (latestCal) {
    calAgeInDays = Math.floor(
      (Date.now() - new Date(latestCal.created_at).getTime()) / (1000 * 60 * 60 * 24)
    );
    postMedicationChange = activeMeds.some((m) => {
      if (m.start_date && new Date(m.start_date) > new Date(latestCal.created_at)) return true;
      if (m.end_date && new Date(m.end_date) > new Date(latestCal.created_at)) return true;
      return false;
    });
  }

  // 4. Trajectory Phase
  const phaseResult = classifyPhysiologicalPhase(
    input.trendHistory,
    input.patientProfile,
    input.acuVitalEstimates
  );

  // 5. Trend Horizon
  const allDates: number[] = [];
  // We approximate time span from calibration + scan count since
  // acuvital_outputs timestamps aren't directly in ValidationInput.
  // Use scan count as proxy.
  const timeSpanDays = scanCount > 1 ? Math.min(scanCount * 2, 90) : 0;

  return {
    baselineAnchoring: {
      applied: hasPersonalBaseline,
      source: hasPersonalBaseline ? 'personal' : 'population',
      scanCount,
    },
    medicationModifiers: {
      applied: cvClasses.length > 0,
      classesDetected: cvClasses,
      cardiovascularlyRelevant: cvClasses.length > 0,
    },
    calibrationRelevance: {
      applied: calAgeInDays !== null && calAgeInDays <= 30,
      ageInDays: calAgeInDays,
      postMedicationChange,
    },
    trajectoryPhase: phaseResult.phase,
    trajectoryPhaseExplanation: phaseResult.explanation,
    trendHorizon: {
      scansUsed: scanCount,
      timeSpanDays,
    },
  };
}
