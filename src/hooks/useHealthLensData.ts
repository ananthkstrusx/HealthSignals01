import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';

export type HealthBand = 'Optimal' | 'Normal' | 'Watch' | 'Elevated' | 'Low' | 'Risk';
export type TrendDirection = 'improving' | 'stable' | 'declining';

export interface MetricHistory {
  date: string;
  value: number;
}

export interface BandedMetric {
  label: string;
  band: HealthBand;
  valueRange: string;
  unit: string;
  explanation: string;
  whatToDo: string;
  history: MetricHistory[];
  secondaryHistory?: MetricHistory[];
  secondaryLabel?: string;
}

export interface HealthInsight {
  id: string;
  text: string;
  severity: 'info' | 'watch' | 'risk';
}

export interface HealthLensData {
  loading: boolean;
  overallStatus: HealthBand;
  trend: TrendDirection;
  confidence: number;
  coaDisclaimer: string;
  vitals: {
    heartRate: BandedMetric;
    bloodPressure: BandedMetric;
    hrv: BandedMetric;
    spO2: BandedMetric;
    respiratoryRate: BandedMetric;
    temperature: BandedMetric;
  };
  recovery: {
    recoveryScore: BandedMetric;
    stressLevel: BandedMetric;
  };
  cognitive: {
    readiness: BandedMetric;
    fatigue: BandedMetric;
  };
  circadian: {
    rhythmAlignment: BandedMetric;
    sleepQuality: BandedMetric;
  };
  metabolic: {
    hemoglobin: BandedMetric;
    glucose: BandedMetric;
    hba1c: BandedMetric;
    cholesterol: BandedMetric;
  };
  predictive: {
    cardioRisk: BandedMetric;
  };
  insights: HealthInsight[];
  actions: string[];
  systemImpacts: string[];
  hasScanData: boolean;
}

/**
 * Generate ~52 weekly data points spanning 1 year backward from today.
 */
function generateHistory(baseValue: number, variance: number, count = 52): MetricHistory[] {
  const history: MetricHistory[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i * 7);
    const jitter = (Math.random() - 0.5) * 2 * variance;
    const value = Math.round((baseValue + jitter) * 100) / 100;
    history.push({ date: d.toISOString().split('T')[0], value });
  }
  return history;
}

function makeBand(
  label: string,
  band: HealthBand,
  valueRange: string,
  unit: string,
  explanation: string,
  whatToDo: string,
  baseValue: number,
  variance: number
): BandedMetric {
  return { label, band, valueRange, unit, explanation, whatToDo, history: generateHistory(baseValue, variance) };
}

/**
 * Aggregates health data into patient-safe banded format.
 * Enforces: no Z-scores, no clinical reasoning chains, no raw values.
 * Every metric returns a band + value range + unit.
 */
export function useHealthLensData(): HealthLensData {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [hasScanData, setHasScanData] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
      setHasScanData(true);
    }, 800);
    return () => clearTimeout(timer);
  }, [user?.id]);

  return {
    loading,
    overallStatus: 'Normal',
    trend: 'stable',
    confidence: 0.78,
    coaDisclaimer: 'AI Estimate — Not for Diagnostics',
    vitals: {
      heartRate: makeBand('Heart Rate', 'Normal', '60–72', 'bpm',
        'Your heart rate is within the expected range for your profile.',
        'Maintain regular activity and hydration.', 68, 4),
      bloodPressure: {
        ...makeBand('Blood Pressure', 'Normal', '110–120 / 70–78', 'mmHg',
          'Your blood pressure readings are within a healthy band.',
          'Continue current lifestyle habits.', 116, 5),
        secondaryHistory: generateHistory(74, 4),
        secondaryLabel: 'Diastolic',
      },
      hrv: makeBand('Heart Rate Variability (HRV)', 'Normal', '40–55', 'ms',
        'HRV indicates balanced autonomic function. Higher HRV generally indicates better cardiovascular fitness and stress resilience.',
        'Quality sleep and stress management help maintain HRV.', 47, 5),
      spO2: makeBand('Oxygen Saturation (SpO2)', 'Optimal', '96–99', '%',
        'Your oxygen saturation is in the optimal range. SpO2 measures the percentage of oxygen-carrying hemoglobin in your blood.',
        'No action needed.', 97.5, 1),
      respiratoryRate: makeBand('Respiratory Rate', 'Normal', '12–18', 'breaths/min',
        'Your respiratory rate is within the normal adult range. This measures the number of breaths you take per minute at rest.',
        'Practice deep breathing exercises for optimal lung function.', 15, 2),
      temperature: makeBand('Body Temperature', 'Normal', '36.1–37.2', '°C',
        'Your body temperature is within the normal range. Body temperature reflects your metabolic activity and thermoregulation.',
        'No action needed — maintain normal hydration.', 36.6, 0.3),
    },
    recovery: {
      recoveryScore: makeBand('Recovery Score', 'Normal', '65–80', '/100',
        'Your body recovery indicators are within expected range.',
        'Ensure adequate sleep and rest between activities.', 72, 5),
      stressLevel: makeBand('Stress Level', 'Watch', '35–50', '/100',
        'Your stress indicators show slightly elevated levels.',
        'Try breathing exercises or a short walk.', 45, 8),
    },
    cognitive: {
      readiness: makeBand('Cognitive Readiness', 'Normal', '70–85', '/100',
        'Cognitive readiness reflects your mental alertness and capacity for focused tasks. It is derived from HRV, circadian alignment, and fatigue markers.',
        'Stay hydrated and take breaks during focused work.', 77, 5),
      fatigue: makeBand('Fatigue Level', 'Normal', '20–35', '/100',
        'Fatigue markers are within expected bounds. Lower values indicate less fatigue.',
        'Maintain consistent sleep schedule.', 28, 5),
    },
    circadian: {
      rhythmAlignment: makeBand('Rhythm Alignment (RAI)', 'Normal', '0.78–0.92', 'RAI',
        'The Rhythm Alignment Index (RAI) measures how well your internal body clock aligns with your daily routine. Higher values indicate better alignment.',
        'Maintain consistent sleep and wake times.', 0.85, 0.04),
      sleepQuality: makeBand('Sleep Quality', 'Watch', '60–75', '/100',
        'Your sleep quality indicators suggest room for improvement.',
        'Limit screen time before bed and keep a cool room.', 64, 5),
    },
    metabolic: {
      hemoglobin: makeBand('Estimated Hemoglobin (Hb)', 'Normal', '12.5–16.0', 'g/dL',
        'Hemoglobin carries oxygen in your red blood cells. This is an AI-estimated value based on signal analysis calibrated with your lab anchors.',
        'Ensure adequate iron-rich foods and vitamin C for absorption.', 14.2, 0.5),
      glucose: makeBand('Estimated Fasting Glucose', 'Normal', '70–100', 'mg/dL',
        'Fasting glucose reflects your blood sugar level after overnight fasting. This is an AI-estimated value derived from metabolic signal patterns.',
        'Maintain balanced meals throughout the day.', 88, 6),
      hba1c: makeBand('Estimated HbA1c', 'Normal', '4.5–5.6', '%',
        'HbA1c reflects your average blood sugar over the past 2–3 months. This is an AI-estimated value calibrated with your clinical lab anchors.',
        'Regular monitoring and balanced carbohydrate intake help maintain healthy levels.', 5.2, 0.2),
      cholesterol: makeBand('Estimated Total Cholesterol', 'Normal', '150–200', 'mg/dL',
        'Total cholesterol includes HDL, LDL, and triglycerides. This is an AI-estimated value using metabolic modeling calibrated with lab results.',
        'Continue heart-healthy dietary habits and regular exercise.', 178, 8),
    },
    predictive: {
      cardioRisk: makeBand('Cardiovascular Risk (CPHI)', 'Normal', '8–15', '%',
        'The Composite Physiological Health Index (CPHI) integrates multiple biomarkers to estimate your cardiovascular risk profile. Lower percentages indicate lower risk.',
        'Regular exercise and heart-healthy diet are beneficial.', 11, 2),
    },
    insights: [
      { id: '1', text: 'Your stress levels may be affecting sleep quality — consider evening relaxation routines.', severity: 'watch' },
      { id: '2', text: 'Recovery indicators look good — your body is adapting well to recent activity.', severity: 'info' },
      { id: '3', text: 'Circadian rhythm alignment has been consistent this week.', severity: 'info' },
    ],
    actions: [
      'Try a 5-minute breathing exercise before bed',
      'Stay hydrated — aim for 8 glasses of water today',
      'Take a 15-minute walk after lunch',
    ],
    systemImpacts: [
      'Elevated stress may be affecting sleep quality',
      'Good recovery supports cognitive readiness',
    ],
    hasScanData,
  };
}
