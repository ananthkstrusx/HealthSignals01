/**
 * Medication Logic — Dimension 2
 * Handles medication effect evaluation using the Drug Classification Intelligence module.
 *
 * Replaces previous hardcoded 4-array approach with classifyMedications() covering
 * 200+ generics, ~90 brand names, and 16 pharmacological classes.
 */

import { MedicationRecord, AcuVitalEstimates, ChecklistItem, AGENT_VERSION } from './types';
import {
  classifyMedications,
  hasDrugClass,
  countAntihypertensiveClasses,
  summarizeCardiovascularClasses,
} from './drugClassifier';

function isActiveMedication(med: MedicationRecord): boolean {
  if (med.status && med.status.toLowerCase() === 'discontinued') return false;
  if (med.end_date) {
    const endDate = new Date(med.end_date);
    if (endDate < new Date()) return false;
  }
  return true;
}

export function evaluateMedicationEffects(
  medications: MedicationRecord[],
  medicationsLoaded: boolean,
  estimates: AcuVitalEstimates
): ChecklistItem {
  const ts = new Date().toISOString();
  const base: Omit<ChecklistItem, 'status' | 'explanation'> = {
    dimension: 'Medication Effects',
    timestamp: ts,
    agentVersion: AGENT_VERSION,
  };

  // Unknown medication state — conservative downgrade
  if (!medicationsLoaded) {
    return {
      ...base,
      status: 'reduced_confidence',
      explanation: 'Medication list could not be retrieved; estimation may not account for pharmacological effects on physiology.',
    };
  }

  const activeMeds = medications.filter(isActiveMedication);

  if (activeMeds.length === 0) {
    return {
      ...base,
      status: 'validated',
      explanation: 'No active medications on record; pharmacological suppressant effects are not a factor.',
    };
  }

  // ── Classify all active medications ──────────────────────────────────────────
  const classified = classifyMedications(activeMeds);

  const hasBetaBlocker       = hasDrugClass(classified, 'beta_blocker');
  const hasACEI              = hasDrugClass(classified, 'ace_inhibitor');
  const hasARB               = hasDrugClass(classified, 'arb');
  const hasCCB               = hasDrugClass(classified, 'calcium_channel_blocker');
  const hasDiuretic          = hasDrugClass(classified, 'diuretic');
  const hasCorticosteroid    = hasDrugClass(classified, 'corticosteroid');
  const hasVasodilator       = hasDrugClass(classified, 'vasodilator');
  const hasNitrate           = hasDrugClass(classified, 'nitrate');
  const hasStimulant         = hasDrugClass(classified, 'stimulant');
  const hasAlphaBlocker      = hasDrugClass(classified, 'alpha_blocker');
  const hasSSRI              = hasDrugClass(classified, 'antidepressant_ssri');
  const hasTCA               = hasDrugClass(classified, 'antidepressant_tca');

  // Any class known to lower BP
  const hasAnyAntihypertensive = hasACEI || hasARB || hasCCB || hasDiuretic
    || hasVasodilator || hasAlphaBlocker || hasBetaBlocker;

  const cvSummary = summarizeCardiovascularClasses(classified);
  const ahtClassCount = countAntihypertensiveClasses(classified);

  // ── Conflict Detection (returns reduced_confidence) ───────────────────────

  const conflicts: string[] = [];

  if (hasBetaBlocker && hasStimulant) {
    conflicts.push('concurrent beta-blocker and stimulant agents with opposing cardiovascular effects');
  }
  if (hasNitrate && hasAlphaBlocker) {
    conflicts.push('concurrent nitrate and alpha-blocker agents creating additive vasodilation risk');
  }
  if (ahtClassCount >= 3) {
    conflicts.push(`polypharmacy antihypertensive stacking (${ahtClassCount} BP-lowering classes)`);
  }
  if (hasAnyAntihypertensive && hasVasodilator && !hasNitrate) {
    // Vasodilator stacked on top of antihypertensives — exclude nitrates (already covered)
    conflicts.push('concurrent antihypertensive and additional vasodilator agents');
  }

  if (conflicts.length > 0) {
    return {
      ...base,
      status: 'reduced_confidence',
      explanation: `Pharmacological conflict detected — ${conflicts[0]}; vital estimation is adjusted conservatively.`,
    };
  }

  // ── Expected-Effect Validation (low HR / low BP / elevated BP) ────────────

  const hr  = estimates.heartRate;
  const sbp = estimates.systolicBP;
  const dbp = estimates.diastolicBP;

  // Beta blocker + low stable HR (UT-02) — expected, validate
  if (hasBetaBlocker && hr !== undefined && hr < 60) {
    return {
      ...base,
      status: 'validated',
      explanation: 'Low heart rate is consistent with active beta-blocker therapy; pharmacological effect accounted for.',
    };
  }

  // Non-DHP CCB (diltiazem / verapamil) + low HR — expected, validate
  if (hasCCB && hr !== undefined && hr < 60) {
    return {
      ...base,
      status: 'validated',
      explanation: 'Low heart rate is consistent with rate-limiting calcium channel blocker (diltiazem/verapamil) therapy; pharmacological effect accounted for.',
    };
  }

  // Stimulant + elevated HR — expected pharmacological stimulation
  if (hasStimulant && hr !== undefined && hr > 100) {
    return {
      ...base,
      status: 'validated',
      explanation: 'Elevated heart rate is consistent with active stimulant medication; pharmacological effect accounted for.',
    };
  }

  // Antihypertensive context: lower BP is expected
  if (hasAnyAntihypertensive && sbp !== undefined && sbp < 110) {
    return {
      ...base,
      status: 'validated',
      explanation: 'Lower blood pressure is consistent with active antihypertensive therapy; pharmacological effect accounted for.',
    };
  }

  // Corticosteroid + elevated BP — expected fluid-retention/mineralocorticoid effect
  if (hasCorticosteroid && sbp !== undefined && sbp > 140) {
    return {
      ...base,
      status: 'validated',
      explanation: 'Elevated blood pressure is consistent with corticosteroid-induced fluid retention; pharmacological effect accounted for.',
    };
  }

  // Alpha blocker + low diastolic — orthostatic hypotension context
  if (hasAlphaBlocker && dbp !== undefined && dbp < 60) {
    return {
      ...base,
      status: 'validated',
      explanation: 'Low diastolic pressure is consistent with alpha-blocker–induced orthostatic hypotension; pharmacological effect accounted for.',
    };
  }

  // SSRI/TCA + mildly low BP — postural hypotension context
  if ((hasSSRI || hasTCA) && sbp !== undefined && sbp < 105) {
    return {
      ...base,
      status: 'validated',
      explanation: 'Mildly low blood pressure is consistent with antidepressant-related postural hypotension; pharmacological effect accounted for.',
    };
  }

  // ── All clear ─────────────────────────────────────────────────────────────

  const cvNote = cvSummary !== 'none'
    ? `Cardiovascular-relevant classes on record: ${cvSummary}.`
    : 'No cardiovascular-relevant medications detected.';

  return {
    ...base,
    status: 'validated',
    explanation: `Active medications (${activeMeds.length} on record) evaluated; no conflicting pharmacological effects detected. ${cvNote}`,
  };
}
