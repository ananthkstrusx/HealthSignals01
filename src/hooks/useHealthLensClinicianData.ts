import { useState, useEffect } from 'react';
import { type HealthBand, type BandedMetric, type TrendDirection, type HealthInsight, type MetricHistory } from './useHealthLensData';

export interface ClinicianAlert {
  id: string;
  text: string;
  severity: 'critical' | 'warning' | 'watch';
}

export interface CarePathway {
  id: string;
  name: string;
  status: 'active' | 'monitoring' | 'resolved';
}

export interface ClinicalTask {
  id: string;
  text: string;
  completed: boolean;
}

export interface TimelineEvent {
  id: string;
  day: string;
  event: string;
  severity: 'info' | 'watch' | 'risk';
}

export interface SystemImpact {
  pattern: string;
  drivers: string[];
  impacts: string[];
  severity: HealthBand;
  trend: TrendDirection;
}

export interface ClinicalInsight {
  id: string;
  text: string;
  explainability: string;
}

export interface ClinicianMetric extends BandedMetric {
  reliability: 'High' | 'Moderate' | 'Low';
  variability: 'Low' | 'Moderate' | 'High';
}

export interface HealthLensClinicianData {
  loading: boolean;
  overallStatus: HealthBand;
  cphiScore: number;
  trend: TrendDirection;
  confidence: number;
  coaDisclaimer: string;
  summaryStatus: 'Optimal' | 'Watch' | 'Risk' | 'Critical';
  summaryInsights: string[];
  vitals: {
    heartRate: ClinicianMetric;
    bloodPressure: ClinicianMetric;
    hrv: ClinicianMetric;
    spO2: ClinicianMetric;
    respiratoryRate: ClinicianMetric;
    temperature: ClinicianMetric;
  };
  recovery: { recoveryScore: ClinicianMetric; stressLevel: ClinicianMetric; pattern: string };
  cognitive: { readiness: ClinicianMetric; fatigue: ClinicianMetric; circadianCorrelation: string };
  circadian: { rhythmAlignment: ClinicianMetric; offset: string; impact: string };
  metabolic: { hemoglobin: ClinicianMetric; glucose: ClinicianMetric; hba1c: ClinicianMetric; cholesterol: ClinicianMetric };
  predictive: { cardioRisk: ClinicianMetric; deteriorationRisk: ClinicianMetric };
  clinicalInsights: ClinicalInsight[];
  systemImpact: SystemImpact;
  carePathways: CarePathway[];
  tasks: ClinicalTask[];
  timeline: TimelineEvent[];
  alerts: ClinicianAlert[];
  actions: string[];
  consentInfo: { status: string; accessList: string[]; scope: string; updatedAt: string };
}

function genHistory(base: number, variance: number, count = 52): MetricHistory[] {
  const h: MetricHistory[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i * 7);
    h.push({ date: d.toISOString().split('T')[0], value: Math.round((base + (Math.random() - 0.5) * 2 * variance) * 100) / 100 });
  }
  return h;
}

function cm(label: string, band: HealthBand, range: string, unit: string, explanation: string, whatToDo: string, base: number, variance: number, reliability: 'High' | 'Moderate' | 'Low' = 'High', variability: 'Low' | 'Moderate' | 'High' = 'Low'): ClinicianMetric {
  return { label, band, valueRange: range, unit, explanation, whatToDo, history: genHistory(base, variance), reliability, variability };
}

export function useHealthLensClinicianData(_patientId: string | null): HealthLensClinicianData {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(t);
  }, [_patientId]);

  return {
    loading,
    overallStatus: 'Watch',
    cphiScore: 72,
    trend: 'declining',
    confidence: 0.87,
    coaDisclaimer: 'AI-generated estimates validated by Clinical Oversight Agent. Not a diagnosis.',
    summaryStatus: 'Watch',
    summaryInsights: [
      'HRV is low with elevated stress markers',
      'Circadian misalignment impacting cognitive readiness',
      'Early deterioration pattern emerging across autonomic systems',
    ],
    vitals: {
      heartRate: cm('Heart Rate', 'Normal', '60–72', 'bpm', 'Resting heart rate within normal limits.', 'Continue monitoring.', 68, 4),
      bloodPressure: cm('Blood Pressure', 'Elevated', '130–138/85–90', 'mmHg', 'Systolic trending upward.', 'Review BP trend and consider intervention.', 134, 4, 'High', 'Moderate'),
      hrv: cm('HRV', 'Low', '28–35', 'ms', 'Heart rate variability is below optimal range.', 'Assess stress load and recovery.', 32, 5, 'High', 'Moderate'),
      spO2: cm('SpO2', 'Normal', '96–98', '%', 'Blood oxygen within range.', 'No action required.', 97, 0.5),
      respiratoryRate: cm('Respiratory Rate', 'Normal', '14–16', 'breaths/min', 'Respiratory rate stable.', 'Continue monitoring.', 15, 1),
      temperature: cm('Body Temperature', 'Normal', '36.1–37.2', '°C', 'Core temperature normal.', 'No action required.', 36.6, 0.3),
    },
    recovery: {
      recoveryScore: cm('Recovery Score', 'Low', '42–55', '%', 'Recovery is below optimal.', 'Recommend reduced activity load.', 48, 6, 'High', 'Moderate'),
      stressLevel: cm('Stress Level', 'Elevated', '68–75', 'units', 'Elevated sympathetic activity.', 'Assess psychosocial factors.', 72, 5, 'High', 'High'),
      pattern: 'Fatigue-driven stress pattern with incomplete recovery cycles',
    },
    cognitive: {
      readiness: cm('Cognitive Readiness', 'Watch', '55–65', '%', 'Readiness impacted by circadian misalignment.', 'Review sleep schedule.', 60, 5, 'Moderate', 'Moderate'),
      fatigue: cm('Fatigue Level', 'Elevated', '62–70', '%', 'Elevated mental fatigue.', 'Consider workload adjustment.', 66, 4, 'Moderate', 'Moderate'),
      circadianCorrelation: 'Cognitive decline correlated with RAI offset of -1.2h',
    },
    circadian: {
      rhythmAlignment: cm('Rhythm Alignment Index', 'Watch', '0.58–0.65', 'RAI', 'Circadian rhythm misaligned.', 'Recommend consistent sleep/wake schedule.', 0.62, 0.05, 'High', 'Moderate'),
      offset: '-1.2 hours from optimal',
      impact: 'Impacting cognitive readiness and recovery efficiency',
    },
    metabolic: {
      hemoglobin: cm('Hemoglobin', 'Normal', '13.5–15.0', 'g/dL', 'Hemoglobin within range.', 'No action required.', 14.2, 0.5),
      glucose: cm('Blood Glucose', 'Normal', '85–100', 'mg/dL', 'Fasting glucose normal.', 'Continue monitoring.', 92, 6),
      hba1c: cm('HbA1c', 'Normal', '5.0–5.6', '%', 'Glycated hemoglobin normal.', 'No action required.', 5.3, 0.2),
      cholesterol: cm('Total Cholesterol', 'Watch', '200–220', 'mg/dL', 'Borderline high.', 'Consider lipid panel review.', 210, 10, 'High', 'Moderate'),
    },
    predictive: {
      cardioRisk: cm('Cardiovascular Risk', 'Watch', '0.65–0.72', 'probability', 'Moderate cardiovascular risk based on composite indicators.', 'Schedule cardiology review.', 0.68, 0.04, 'High', 'Moderate'),
      deteriorationRisk: cm('Deterioration Risk', 'Watch', '0.45–0.55', 'probability', 'Early signs of systemic decline.', 'Increase monitoring frequency.', 0.50, 0.05, 'Moderate', 'Moderate'),
    },
    clinicalInsights: [
      { id: '1', text: 'Autonomic imbalance detected — sympathetic dominance pattern', explainability: 'HRV ↓ + Stress ↑ → Sympathetic dominance' },
      { id: '2', text: 'Fatigue-driven stress pattern with incomplete recovery', explainability: 'Recovery ↓ + Fatigue ↑ → Chronic stress loop' },
      { id: '3', text: 'Early multi-system deterioration signal emerging', explainability: 'HRV ↓ + Recovery ↓ + RAI ↓ → Systemic decline' },
    ],
    systemImpact: {
      pattern: 'Autonomic Overload',
      drivers: ['HRV ↓', 'Stress ↑', 'Recovery ↓'],
      impacts: ['Cardiovascular strain increasing', 'Cognitive decline observed', 'Recovery capacity reduced'],
      severity: 'Watch',
      trend: 'declining',
    },
    carePathways: [
      { id: '1', name: 'Cardiovascular Risk Management', status: 'active' },
      { id: '2', name: 'Recovery & Fatigue Protocol', status: 'active' },
      { id: '3', name: 'Circadian Realignment', status: 'monitoring' },
    ],
    tasks: [
      { id: '1', text: 'Review BP trend over last 2 weeks', completed: false },
      { id: '2', text: 'Monitor recovery scores for 3 days', completed: false },
      { id: '3', text: 'Schedule follow-up appointment', completed: false },
      { id: '4', text: 'Order comprehensive lipid panel', completed: false },
      { id: '5', text: 'Review sleep hygiene recommendations with patient', completed: false },
    ],
    timeline: [
      { id: '1', day: 'Day 1', event: 'HRV dropped below 35ms baseline', severity: 'watch' },
      { id: '2', day: 'Day 2', event: 'Stress markers elevated to 72 units', severity: 'watch' },
      { id: '3', day: 'Day 3', event: 'Recovery score declined to 48%', severity: 'risk' },
      { id: '4', day: 'Day 4', event: 'BP trending upward — 136/88 mmHg', severity: 'watch' },
      { id: '5', day: 'Day 5', event: 'Cognitive readiness dropped to 58%', severity: 'watch' },
    ],
    alerts: [
      { id: '1', text: 'HRV critically low — below 30ms threshold', severity: 'critical' },
      { id: '2', text: 'Blood pressure trending upward — sustained above 130 systolic', severity: 'warning' },
      { id: '3', text: 'Circadian misalignment — RAI below 0.65', severity: 'watch' },
    ],
    actions: [
      'Review BP trend', 'Monitor recovery', 'Schedule follow-up', 'Order labs', 'Escalate if declining',
    ],
    consentInfo: {
      status: 'Active',
      accessList: ['Assigned Physician', 'Care Team'],
      scope: 'Latest + Historical Data',
      updatedAt: new Date().toISOString().split('T')[0],
    },
  };
}
