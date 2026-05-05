/**
 * Triage Engine — Risk score computation, priority mapping, SLA deadline calculation.
 * Inputs: AFib risk, HRV/Stress anomaly, Glucose out-of-range, Circadian disruption.
 */

export type TriagePriority = 'critical' | 'high' | 'normal';

export interface TriageResult {
  riskScore: number;
  priority: TriagePriority;
  slaDeadlineAt: Date;
  factors: {
    afibRisk: number;
    hrvStressAnomaly: number;
    glucoseOutOfRange: number;
    circadianDisruption: number;
  };
}

interface TriageInputs {
  /** AFib probability 0–1 */
  afibRisk?: number;
  /** HRV in ms — below 30 is concerning */
  hrv?: number;
  /** Stress level 0–100 */
  stressLevel?: number;
  /** Fasting glucose mg/dL */
  glucose?: number;
  /** Rhythm Alignment Index 0–1 */
  circadianRAI?: number;
}

const WEIGHTS = {
  afib: 0.3,
  hrvStress: 0.25,
  glucose: 0.2,
  circadian: 0.25,
} as const;

const SLA_MINUTES: Record<TriagePriority, number> = {
  critical: 2,
  high: 10,
  normal: 30,
};

function normalizeAfibRisk(value?: number): number {
  if (value == null) return 0;
  return Math.min(Math.max(value, 0), 1);
}

function normalizeHrvStress(hrv?: number, stress?: number): number {
  let score = 0;
  if (hrv != null) {
    // HRV below 30ms is high risk, above 60ms is low risk
    score += Math.max(0, 1 - hrv / 60);
  }
  if (stress != null) {
    // Stress above 70 is high risk
    score += Math.min(stress / 100, 1);
  }
  return hrv != null && stress != null ? score / 2 : score;
}

function normalizeGlucose(glucose?: number): number {
  if (glucose == null) return 0;
  // Normal range: 70-100 mg/dL
  if (glucose >= 70 && glucose <= 100) return 0;
  if (glucose < 70) return Math.min((70 - glucose) / 30, 1); // Hypoglycemia risk
  return Math.min((glucose - 100) / 100, 1); // Hyperglycemia risk
}

function normalizeCircadian(rai?: number): number {
  if (rai == null) return 0;
  // RAI of 1.0 = perfect alignment, below 0.6 = severe disruption
  return Math.max(0, 1 - rai);
}

export function computeTriageScore(inputs: TriageInputs): TriageResult {
  const factors = {
    afibRisk: normalizeAfibRisk(inputs.afibRisk),
    hrvStressAnomaly: normalizeHrvStress(inputs.hrv, inputs.stressLevel),
    glucoseOutOfRange: normalizeGlucose(inputs.glucose),
    circadianDisruption: normalizeCircadian(inputs.circadianRAI),
  };

  const riskScore = Math.round((
    factors.afibRisk * WEIGHTS.afib +
    factors.hrvStressAnomaly * WEIGHTS.hrvStress +
    factors.glucoseOutOfRange * WEIGHTS.glucose +
    factors.circadianDisruption * WEIGHTS.circadian
  ) * 10000) / 10000;

  const priority: TriagePriority =
    riskScore > 0.7 ? 'critical' :
    riskScore > 0.4 ? 'high' : 'normal';

  const slaDeadlineAt = new Date(Date.now() + SLA_MINUTES[priority] * 60 * 1000);

  return { riskScore, priority, slaDeadlineAt, factors };
}

export function getPriorityLabel(priority: TriagePriority): string {
  switch (priority) {
    case 'critical': return 'Critical (< 2 min)';
    case 'high': return 'High (< 10 min)';
    case 'normal': return 'Normal (< 30 min)';
  }
}

export function getRiskBadgeColor(riskScore: number): string {
  if (riskScore > 0.7) return 'bg-red-500/20 text-red-600 border-red-500/30';
  if (riskScore > 0.4) return 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30';
  return 'bg-green-500/20 text-green-600 border-green-500/30';
}

export function getRiskLabel(riskScore: number): string {
  if (riskScore > 0.7) return 'High Risk';
  if (riskScore > 0.4) return 'Needs Review';
  return 'Stable';
}
