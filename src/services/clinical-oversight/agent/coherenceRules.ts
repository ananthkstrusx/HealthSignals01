/**
 * Coherence Rules — Dimensions 1, 5, 6, 8
 * Covers: Patient Profile Coherence, Trend Continuity, Cross-System Coherence, Overall Plausibility
 *
 * v2.0.0: Each function also returns a numeric score alongside legacy status.
 */

import { ValidationStatus, PatientProfile, AcuVitalEstimates, TrendHistory, ChecklistItem, AGENT_VERSION, PersonalizedEnvelopes } from './types';

/** Convert a numeric score (0-1) to legacy ValidationStatus */
export function statusFromScore(score: number): ValidationStatus {
  if (score >= 0.75) return 'validated';
  if (score >= 0.5) return 'reduced_confidence';
  return 'not_validated';
}

/** Dim 1: Patient Profile Coherence (with personalized envelopes) */
export function evaluatePatientProfileCoherence(
  profile: PatientProfile,
  estimates: AcuVitalEstimates,
  envelopes?: PersonalizedEnvelopes
): ChecklistItem {
  const ts = new Date().toISOString();
  const base: Omit<ChecklistItem, 'status' | 'explanation'> = {
    dimension: 'Patient Profile Coherence',
    timestamp: ts,
    agentVersion: AGENT_VERSION,
  };

  // If no baseline data, be conservative
  if (
    profile.baselineHR === undefined &&
    profile.baselineSystolic === undefined &&
    profile.baselineSpO2 === undefined
  ) {
    return {
      ...base,
      status: 'reduced_confidence',
      explanation: 'No personal baseline on file; estimation compared against population norms only.',
      score: 0.6,
    };
  }

  // Personalized envelope multipliers (default 2 SD)
  const hrMult = envelopes?.hrMultiplier ?? 2;
  const bpMult = envelopes?.bpMultiplier ?? 2;
  const spo2Mult = envelopes?.spO2Multiplier ?? 2;

  // Baseline shifts (for Adapting phase)
  const hrShift = envelopes?.hrBaselineShift ?? 0;
  const sysShift = envelopes?.systolicBaselineShift ?? 0;

  const violations: string[] = [];
  const sigScores: number[] = [];

  if (
    estimates.heartRate !== undefined &&
    profile.baselineHR !== undefined &&
    profile.stdDevHR !== undefined
  ) {
    const adjustedBaseline = profile.baselineHR + hrShift;
    const delta = Math.abs(estimates.heartRate - adjustedBaseline);
    const threshold = hrMult * profile.stdDevHR;
    sigScores.push(threshold > 0 ? Math.max(0, 1 - delta / (threshold * 1.5)) : 1);
    if (delta > threshold) {
      violations.push(`HR ${estimates.heartRate} bpm deviates >${hrMult.toFixed(1)} SD from baseline ${adjustedBaseline.toFixed(0)} bpm`);
    }
  }

  if (
    estimates.systolicBP !== undefined &&
    profile.baselineSystolic !== undefined &&
    profile.stdDevSystolic !== undefined
  ) {
    const adjustedBaseline = profile.baselineSystolic + sysShift;
    const delta = Math.abs(estimates.systolicBP - adjustedBaseline);
    const threshold = bpMult * profile.stdDevSystolic;
    sigScores.push(threshold > 0 ? Math.max(0, 1 - delta / (threshold * 1.5)) : 1);
    if (delta > threshold) {
      violations.push(`Systolic BP ${estimates.systolicBP} mmHg deviates >${bpMult.toFixed(1)} SD from baseline`);
    }
  }

  if (
    estimates.spO2 !== undefined &&
    profile.baselineSpO2 !== undefined &&
    profile.stdDevSpO2 !== undefined
  ) {
    const delta = Math.abs(estimates.spO2 - profile.baselineSpO2);
    const threshold = spo2Mult * profile.stdDevSpO2;
    sigScores.push(threshold > 0 ? Math.max(0, 1 - delta / (threshold * 1.5)) : 1);
    if (delta > threshold) {
      violations.push(`SpO₂ ${estimates.spO2}% deviates >${spo2Mult.toFixed(1)} SD from baseline`);
    }
  }

  const score = sigScores.length > 0
    ? sigScores.reduce((a, b) => a + b, 0) / sigScores.length
    : 0.8;

  if (violations.length === 0) {
    const personalized = envelopes ? ' using personalized expectation envelopes' : '';
    return {
      ...base,
      status: 'validated',
      explanation: `Estimation aligns with the patient's personal physiological baseline${personalized}.`,
      score,
    };
  }

  return {
    ...base,
    status: 'reduced_confidence',
    explanation: `Estimation shows deviation from personal baseline: ${violations[0]}.`,
    score,
  };
}

/** Dim 5: Trend Continuity */
export function evaluateTrendContinuity(
  trend: TrendHistory,
  estimates: AcuVitalEstimates
): ChecklistItem {
  const ts = new Date().toISOString();
  const base: Omit<ChecklistItem, 'status' | 'explanation'> = {
    dimension: 'Trend Continuity',
    timestamp: ts,
    agentVersion: AGENT_VERSION,
  };

  const hrHistory = trend.hrHistory ?? [];
  const sysHistory = trend.systolicHistory ?? [];

  if (hrHistory.length < 2 && sysHistory.length < 2) {
    return {
      ...base,
      status: 'validated',
      explanation: 'Insufficient scan history for trend comparison; no continuity violations detected.',
      score: 0.8,
    };
  }

  // Check for sudden direction reversal in HR
  if (hrHistory.length >= 2 && estimates.heartRate !== undefined) {
    const prevTrend = hrHistory.length >= 2 ? hrHistory[hrHistory.length - 1] - hrHistory[0] : 0;
    const currentDelta = estimates.heartRate - (hrHistory[hrHistory.length - 1] ?? estimates.heartRate);
    // Reversal: previous trend was > +10 or < -10 and current goes opposite
    if (Math.abs(prevTrend) > 10 && Math.sign(currentDelta) !== Math.sign(prevTrend) && Math.abs(currentDelta) > 10) {
      return {
        ...base,
        status: 'reduced_confidence',
        explanation: 'Heart rate trend shows a directional reversal compared to prior readings.',
        score: 0.55,
      };
    }
  }

  return {
    ...base,
    status: 'validated',
    explanation: 'Current estimation is consistent with the direction of recent scan history.',
    score: 0.9,
  };
}

/** Dim 6: Cross-System Physiological Coherence */
export function evaluateCrossSystemCoherence(estimates: AcuVitalEstimates): ChecklistItem {
  const ts = new Date().toISOString();
  const base: Omit<ChecklistItem, 'status' | 'explanation'> = {
    dimension: 'Cross-System Physiological Coherence',
    timestamp: ts,
    agentVersion: AGENT_VERSION,
  };

  const { spO2, respiratoryRate } = estimates;

  // If SpO2 drops significantly (< 94%) but RR is not elevated, flag incoherence
  if (spO2 !== undefined && respiratoryRate !== undefined) {
    if (spO2 < 94 && respiratoryRate < 14) {
      return {
        ...base,
        status: 'not_validated',
        explanation: 'Oxygen saturation drop is not accompanied by expected respiratory rate change; physiological coherence cannot be confirmed.',
        score: 0.2,
      };
    }
    // Normal SpO2 with very high RR is also suspicious
    if (spO2 > 97 && respiratoryRate > 25) {
      return {
        ...base,
        status: 'reduced_confidence',
        explanation: 'Elevated respiratory rate without corresponding oxygen saturation change warrants review.',
        score: 0.55,
      };
    }
  }

  if (spO2 === undefined && respiratoryRate === undefined) {
    return {
      ...base,
      status: 'validated',
      explanation: 'Cross-system coherence check not applicable; SpO₂ and respiratory data not available for this scan.',
      score: 0.85,
    };
  }

  return {
    ...base,
    status: 'validated',
    explanation: 'Physiological parameters across systems are mutually consistent.',
    score: 0.92,
  };
}

/** Dim 8: Overall Clinical Plausibility */
export function evaluateOverallPlausibility(
  priorItems: ChecklistItem[]
): ChecklistItem {
  const ts = new Date().toISOString();
  const notValidatedCount = priorItems.filter(i => i.status === 'not_validated').length;
  const reducedCount = priorItems.filter(i => i.status === 'reduced_confidence').length;

  // Compute score from prior item scores
  const priorScores = priorItems.map(i => i.score ?? (i.status === 'validated' ? 0.9 : i.status === 'reduced_confidence' ? 0.6 : 0.3));
  const avgScore = priorScores.reduce((a, b) => a + b, 0) / priorScores.length;

  if (notValidatedCount >= 2) {
    return {
      dimension: 'Overall Clinical Plausibility',
      status: 'not_validated',
      explanation: `${notValidatedCount} validation dimensions could not be confirmed; overall physiological plausibility is insufficient.`,
      timestamp: ts,
      agentVersion: AGENT_VERSION,
      score: Math.min(avgScore, 0.35),
    };
  }

  if (notValidatedCount === 1 || reducedCount >= 3) {
    return {
      dimension: 'Overall Clinical Plausibility',
      status: 'reduced_confidence',
      explanation: 'Some validation dimensions indicate reduced confidence; overall plausibility is conditionally supported.',
      timestamp: ts,
      agentVersion: AGENT_VERSION,
      score: Math.min(avgScore, 0.65),
    };
  }

  return {
    dimension: 'Overall Clinical Plausibility',
    status: 'validated',
    explanation: 'All evaluated dimensions support physiological plausibility of this estimation.',
    timestamp: ts,
    agentVersion: AGENT_VERSION,
    score: avgScore,
  };
}

/** Determine worst overall status from a list of items */
export function deriveOverallStatus(items: ChecklistItem[]): ValidationStatus {
  if (items.some(i => i.status === 'not_validated')) return 'not_validated';
  if (items.some(i => i.status === 'reduced_confidence')) return 'reduced_confidence';
  return 'validated';
}
