/**
 * Tooltip definitions for all biomarkers, vitals, bio-resilience indicators, and risk assessments
 */

export const BIOMARKER_TOOLTIPS = {
  // Vitals
  heartRate: {
    title: 'Heart Rate',
    description: 'Number of heart beats per minute. Normal: 60-100 bpm.\n\n💡 Low: Dizziness, fatigue (may indicate excellent fitness in athletes)\n⚠️ High: Stress, heart strain, possible arrhythmia'
  },
  bloodPressure: {
    title: 'Blood Pressure',
    description: 'Pressure in arteries (systolic/diastolic). Normal: ~120/80 mmHg.\n\n💡 Low: Fainting, poor circulation, dizziness\n⚠️ High: Stroke risk, heart disease, kidney damage'
  },
  spO2: {
    title: 'Blood Oxygen Saturation (SpO2)',
    description: 'Percentage of oxygen in blood. Normal: 95-100%.\n\n💡 Low: Breathing issues, fatigue, potential hypoxia\n⚠️ High: Rarely concerning (hyperoxia only in extreme cases)'
  },
  respirationRate: {
    title: 'Respiration Rate',
    description: 'Number of breaths per minute. Normal: 12-20 breaths/min.\n\n💡 Low: Slowed metabolism, respiratory depression\n⚠️ High: Anxiety, lung strain, hyperventilation'
  },
  temperature: {
    title: 'Body Temperature',
    description: 'Core body temperature. Normal: 97.0-99.0°F (36.1-37.2°C).\n\n💡 Low: Hypothermia, slowed metabolism\n⚠️ High: Fever, infection, heat stress'
  },
  hrv: {
    title: 'Heart Rate Variability (HRV)',
    description: 'Variation in time between heartbeats - measures stress resilience and autonomic balance.\n\n💡 Low: Cardiovascular risk, chronic stress\n⚠️ High: Strong adaptability, good recovery capacity'
  },
  hrvSDNN: {
    title: 'HRV - SDNN',
    description: 'Standard deviation of NN intervals - overall heart rhythm variability. Normal: >50 ms.\n\n💡 Low: Cardiovascular risk, poor adaptability\n⚠️ High: Strong adaptability, healthy autonomic function'
  },
  hrvRMSSD: {
    title: 'HRV - RMSSD',
    description: 'Root mean square of successive differences - stress recovery ability. Normal: >30 ms.\n\n💡 Low: Poor resilience, chronic stress\n⚠️ High: Good flexibility, excellent recovery'
  },
  lfhf: {
    title: 'LF/HF Ratio',
    description: 'Balance between sympathetic (stress) and parasympathetic (relaxation) nervous systems. Normal: ~1.0.\n\n💡 Low: Fatigue, burnout, excessive relaxation\n⚠️ High: Anxiety, overdrive, chronic stress response'
  },
  circadian: {
    title: 'Circadian (RAI %)',
    description: 'Respiratory Amplitude Index - daily rhythm strength. Normal: >40%.\n\n💡 Low: Sleep issues, low energy, disrupted rhythm\n⚠️ High: Healthy rhythm, good sleep-wake cycle'
  },

  // Biomarkers
  hemoglobin: {
    title: 'Hemoglobin',
    description: 'Oxygen-carrying protein in blood. Normal: M: 13.5-17.5 g/dL, F: 12.0-15.5 g/dL.\n\n💡 Low: Fatigue, anemia, poor oxygen delivery\n⚠️ High: Dehydration, blood thickening (polycythemia)'
  },
  hbA1c: {
    title: 'HbA1c (Glycated Hemoglobin)',
    description: '3-month average blood sugar. Normal: <5.7%, Prediabetes: 5.7-6.4%, Diabetes: ≥6.5%.\n\n💡 Low: Risk of hypoglycemia (rare)\n⚠️ High: Diabetes risk, poor glucose control, organ damage'
  },
  totalCholesterol: {
    title: 'Total Cholesterol',
    description: 'Fat levels in blood. Normal: <200 mg/dL.\n\n💡 Low: Hormonal imbalance, malnutrition\n⚠️ High: Heart disease, clogged arteries, stroke risk'
  },
  bloodGlucose: {
    title: 'Blood Glucose',
    description: 'Current blood sugar level. Normal fasting: 74-106 mg/dL.\n\n💡 Low: Dizziness, confusion, shakiness (hypoglycemia)\n⚠️ High: Diabetes, organ damage, nerve problems'
  },
  bilirubin: {
    title: 'Bilirubin',
    description: 'Liver function marker from red blood cell breakdown. Normal: 0.1-1.2 mg/dL.\n\n💡 Low: Rare concern\n⚠️ High: Liver disease, jaundice, hemolytic conditions'
  },
  ldlCholesterol: {
    title: 'LDL Cholesterol',
    description: '"Bad" cholesterol that builds up in arteries. Optimal: <100 mg/dL.\n\n💡 Low: Reduced cardiovascular risk\n⚠️ High: Atherosclerosis, heart attack, stroke risk'
  },
  hdlCholesterol: {
    title: 'HDL Cholesterol',
    description: '"Good" cholesterol that removes excess cholesterol. Optimal: >60 mg/dL.\n\n💡 Low: Increased heart disease risk\n⚠️ High: Protective against cardiovascular disease'
  },
  triglycerides: {
    title: 'Triglycerides',
    description: 'Most common type of fat in blood. Normal: <150 mg/dL.\n\n💡 Low: Generally healthy\n⚠️ High: Heart disease risk, pancreatitis, metabolic syndrome'
  },

  // Bio-Resilience Indicators
  hydration: {
    title: 'Hydration Level',
    description: 'Body water percentage. Normal: ~60-70% body water.\n\n💡 Low: Fatigue, poor focus, reduced performance\n⚠️ High: Electrolyte imbalance (rare, usually healthy)'
  },
  stressLevel: {
    title: 'Stress Level',
    description: 'Body\'s tension level from physiological markers. Healthy: <4/10.\n\n💡 Low: Calm, regulated nervous system\n⚠️ High: Sleep issues, hormonal imbalance, burnout risk'
  },
  fatigue: {
    title: 'Fatigue Score',
    description: 'Energy drain assessment. Healthy: <4/10.\n\n💡 Low: High energy, good recovery\n⚠️ High: Burnout, poor recovery, chronic fatigue'
  },
  bioResilienceScore: {
    title: 'Bio-resilience Score',
    description: 'Overall adaptability and recovery capacity. Healthy: >70.\n\n💡 Low: Vulnerability to stress, reduced adaptability\n⚠️ High: Strong recovery capacity, excellent stress resilience'
  },

  // Risk Assessment
  cardiovascularRisk: {
    title: 'Cardiovascular Risk',
    description: '10-year heart disease likelihood. Healthy: <10%.\n\n💡 Low: Low future risk, good heart health\n⚠️ High: Lifestyle changes needed, consider medical evaluation'
  },
  diabetesRisk: {
    title: 'Diabetes Risk',
    description: 'Type 2 diabetes chance assessment. Healthy: <5%.\n\n💡 Low: Low likelihood, good metabolic health\n⚠️ High: Monitor sugar and habits, preventive measures needed'
  },
  cardiacRisk: {
    title: 'Cardiac Event Risk',
    description: 'Sudden heart issue risk prediction. Healthy: <10%.\n\n💡 Low: Stable heart, low event risk\n⚠️ High: May need cardiac evaluation, lifestyle modification'
  },
  metabolicRisk: {
    title: 'Metabolic Risk',
    description: 'Risk of obesity-related conditions. Healthy: <10%.\n\n💡 Low: Balanced metabolism, healthy weight\n⚠️ High: Risk of insulin resistance, metabolic syndrome'
  },
  overallHealthRisk: {
    title: 'Overall Health Risk',
    description: 'Combined health score across all systems. Healthy: <10%.\n\n💡 Low: Good system balance, comprehensive health\n⚠️ High: Multiple system vulnerabilities, need intervention'
  },

  // Additional Metrics
  confidenceScore: {
    title: 'Confidence Score',
    description: 'AI analysis confidence with ML fine-tuning. Indicates measurement reliability based on signal quality and algorithmic certainty.\n\n💡 Low: Retake scan recommended, poor signal quality\n⚠️ High: Reliable measurement, high signal quality'
  }
};

export function getTooltip(key: string) {
  return BIOMARKER_TOOLTIPS[key as keyof typeof BIOMARKER_TOOLTIPS] || {
    title: key,
    description: 'No description available.'
  };
}
