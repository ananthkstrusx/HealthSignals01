/**
 * Comprehensive Medical Explanations for All Biomarkers, Vitals, and Risk Scores
 * These are displayed as tooltips on hover
 */

export interface MetricExplanation {
  name: string;
  description: string;
  normalRange: string;
  clinicalSignificance: string;
  whatItMeans: string;
}

export const VITAL_SIGNS_EXPLANATIONS: Record<string, MetricExplanation> = {
  heart_rate: {
    name: 'Heart Rate (HR)',
    description: 'Number of heartbeats per minute, measured via photoplethysmography (PPG) from blood flow patterns.',
    normalRange: '60-100 bpm (adults at rest)',
    clinicalSignificance: 'Reflects cardiac function, fitness level, stress response, and metabolic state.',
    whatItMeans: 'Lower resting HR often indicates better cardiovascular fitness. Elevated HR may suggest stress, dehydration, fever, or cardiovascular issues.'
  },
  systolic_bp: {
    name: 'Systolic Blood Pressure',
    description: 'Peak pressure in arteries during heart contraction (systole).',
    normalRange: '90-120 mmHg',
    clinicalSignificance: 'Primary indicator of hypertension risk and cardiovascular health.',
    whatItMeans: 'Elevated systolic pressure increases risk of stroke, heart attack, and kidney disease. Consistent readings >140 mmHg indicate hypertension.'
  },
  diastolic_bp: {
    name: 'Diastolic Blood Pressure',
    description: 'Minimum pressure in arteries when heart relaxes between beats (diastole).',
    normalRange: '60-80 mmHg',
    clinicalSignificance: 'Reflects vascular resistance and cardiac workload.',
    whatItMeans: 'Consistently high diastolic pressure (>90 mmHg) indicates sustained arterial stress and increased cardiovascular risk.'
  },
  blood_pressure: {
    name: 'Blood Pressure (BP)',
    description: 'Force of blood against arterial walls, expressed as systolic/diastolic (e.g., 120/80).',
    normalRange: '90-120 / 60-80 mmHg',
    clinicalSignificance: 'Critical vital sign for assessing cardiovascular health and disease risk.',
    whatItMeans: 'High BP damages blood vessels over time. Low BP may cause dizziness and organ hypoperfusion.'
  },
  spO2: {
    name: 'Oxygen Saturation (SpO2)',
    description: 'Percentage of hemoglobin molecules carrying oxygen in arterial blood.',
    normalRange: '95-100%',
    clinicalSignificance: 'Indicates respiratory efficiency and oxygen delivery to tissues.',
    whatItMeans: 'Values <90% (hypoxemia) require immediate medical attention. Reduced SpO2 may indicate lung disease, heart problems, or anemia.'
  },
  respiration_rate: {
    name: 'Respiration Rate (RR)',
    description: 'Number of breaths per minute, derived from subtle PPG signal variations or motion analysis.',
    normalRange: '12-20 breaths/min (adults)',
    clinicalSignificance: 'Key indicator of respiratory and metabolic function.',
    whatItMeans: 'Elevated RR may indicate infection, pain, anxiety, or respiratory distress. Low RR can suggest respiratory depression or neurological issues.'
  },
  temperature: {
    name: 'Body Temperature',
    description: 'Core body temperature estimated from peripheral perfusion and metabolic signatures.',
    normalRange: '97.8-99.1°F (36.5-37.3°C)',
    clinicalSignificance: 'Reflects metabolic rate, infection status, and thermoregulatory function.',
    whatItMeans: 'Fever (>100.4°F) suggests infection or inflammation. Hypothermia (<95°F) can be life-threatening.'
  },
  hrv: {
    name: 'Heart Rate Variability (HRV)',
    description: 'Variation in time intervals between consecutive heartbeats, reflecting autonomic nervous system balance.',
    normalRange: 'SDNN: >50ms, RMSSD: >20ms',
    clinicalSignificance: 'Gold standard biomarker for stress, recovery, and autonomic health.',
    whatItMeans: 'Higher HRV indicates better stress resilience and cardiovascular fitness. Low HRV suggests chronic stress, poor recovery, or autonomic dysfunction.'
  },
  hrv_rmssd: {
    name: 'HRV - RMSSD',
    description: 'Root Mean Square of Successive Differences between heartbeats. Measures parasympathetic (vagal) activity.',
    normalRange: '>20-40 ms (age-dependent)',
    clinicalSignificance: 'Reflects recovery capacity and relaxation response.',
    whatItMeans: 'Higher RMSSD = stronger "rest and digest" function. Low values indicate poor recovery or chronic stress.'
  },
  hrv_sdnn: {
    name: 'HRV - SDNN',
    description: 'Standard Deviation of NN intervals. Comprehensive measure of overall HRV.',
    normalRange: '>50 ms (healthy adults)',
    clinicalSignificance: 'Overall cardiac autonomic modulation and long-term health indicator.',
    whatItMeans: 'SDNN >100ms is excellent. <50ms indicates autonomic dysfunction and increased mortality risk.'
  },
  lf_hf_ratio: {
    name: 'LF/HF Ratio',
    description: 'Ratio of Low Frequency to High Frequency HRV components. Reflects sympathetic/parasympathetic balance.',
    normalRange: '0.5-2.0 (balanced)',
    clinicalSignificance: 'Stress vs. relaxation indicator.',
    whatItMeans: 'High ratio (>2.0) = sympathetic dominance (stress). Low ratio (<0.5) = excessive parasympathetic tone (potential fatigue).'
  }
};

export const BIOMARKER_EXPLANATIONS: Record<string, MetricExplanation> = {
  hba1c: {
    name: 'Hemoglobin A1c (HbA1c)',
    description: 'Average blood glucose levels over past 2-3 months via glycated hemoglobin measurement.',
    normalRange: '<5.7% (normal), 5.7-6.4% (prediabetes), ≥6.5% (diabetes)',
    clinicalSignificance: 'Gold standard for diabetes diagnosis and glycemic control monitoring.',
    whatItMeans: 'Each 1% increase above 7% increases diabetic complications risk by ~30%. Tight control prevents retinopathy, neuropathy, nephropathy.'
  },
  hemoglobin: {
    name: 'Hemoglobin (Hb)',
    description: 'Oxygen-carrying protein in red blood cells, estimated via spectral analysis of blood absorption.',
    normalRange: 'Men: 13.8-17.2 g/dL, Women: 12.1-15.1 g/dL',
    clinicalSignificance: 'Primary indicator of anemia or polycythemia.',
    whatItMeans: 'Low Hb causes fatigue, weakness, shortness of breath. High Hb may indicate dehydration or blood disorders.'
  },
  blood_glucose: {
    name: 'Blood Glucose',
    description: 'Current blood sugar level, inferred from metabolic and perfusion signatures.',
    normalRange: 'Fasting: 70-99 mg/dL, Random: <140 mg/dL',
    clinicalSignificance: 'Immediate metabolic state and diabetes screening.',
    whatItMeans: 'Fasting glucose >126 mg/dL indicates diabetes. Hypoglycemia (<70 mg/dL) can cause confusion, seizures, loss of consciousness.'
  },
  total_cholesterol: {
    name: 'Total Cholesterol',
    description: 'Sum of all cholesterol types (LDL, HDL, VLDL) in blood.',
    normalRange: '<200 mg/dL (desirable), 200-239 (borderline high), ≥240 (high)',
    clinicalSignificance: 'Cardiovascular disease risk marker.',
    whatItMeans: 'High cholesterol contributes to atherosclerosis (plaque buildup), increasing heart attack and stroke risk.'
  },
  bilirubin: {
    name: 'Bilirubin',
    description: 'Yellow pigment from red blood cell breakdown, estimated via skin/sclera spectral analysis.',
    normalRange: '0.1-1.2 mg/dL',
    clinicalSignificance: 'Liver function and hemolysis indicator.',
    whatItMeans: 'Elevated bilirubin causes jaundice (yellowing). May indicate liver disease, bile duct obstruction, or excessive RBC destruction.'
  },
  ldl_cholesterol: {
    name: 'LDL Cholesterol',
    description: '"Bad cholesterol" - deposits cholesterol in arterial walls.',
    normalRange: '<100 mg/dL (optimal), 100-129 (near optimal)',
    clinicalSignificance: 'Primary target for cardiovascular risk reduction.',
    whatItMeans: 'Each 39 mg/dL reduction in LDL decreases major cardiovascular events by ~20%.'
  },
  hdl_cholesterol: {
    name: 'HDL Cholesterol',
    description: '"Good cholesterol" - removes cholesterol from arteries and transports to liver.',
    normalRange: '>40 mg/dL (men), >50 mg/dL (women)',
    clinicalSignificance: 'Protective against atherosclerosis.',
    whatItMeans: 'Higher HDL is better. Every 1 mg/dL increase in HDL reduces cardiovascular risk by 2-3%.'
  },
  triglycerides: {
    name: 'Triglycerides',
    description: 'Most common type of fat in blood, stored energy from food.',
    normalRange: '<150 mg/dL (normal), 150-199 (borderline high)',
    clinicalSignificance: 'Metabolic syndrome and pancreatitis risk indicator.',
    whatItMeans: 'Very high levels (>500 mg/dL) can cause acute pancreatitis. Elevated levels increase cardiovascular disease risk.'
  },
  creatinine: {
    name: 'Creatinine',
    description: 'Waste product from muscle metabolism, filtered by kidneys.',
    normalRange: 'Men: 0.74-1.35 mg/dL, Women: 0.59-1.04 mg/dL',
    clinicalSignificance: 'Most reliable kidney function marker.',
    whatItMeans: 'Elevated creatinine indicates reduced kidney filtration (chronic kidney disease or acute kidney injury).'
  },
  bun: {
    name: 'Blood Urea Nitrogen (BUN)',
    description: 'Nitrogen-containing waste from protein breakdown.',
    normalRange: '7-20 mg/dL',
    clinicalSignificance: 'Kidney function and hydration status.',
    whatItMeans: 'High BUN suggests kidney dysfunction, dehydration, or high protein diet. Low BUN may indicate liver disease or malnutrition.'
  },
  albumin: {
    name: 'Albumin',
    description: 'Main protein in blood plasma, maintains oncotic pressure.',
    normalRange: '3.4-5.4 g/dL',
    clinicalSignificance: 'Liver function, nutrition status, and chronic disease marker.',
    whatItMeans: 'Low albumin causes edema and indicates malnutrition, liver disease, or kidney disease.'
  }
};

export const BIO_RESILIENCE_EXPLANATIONS: Record<string, MetricExplanation> = {
  hydration: {
    name: 'Hydration Index',
    description: 'Estimated fluid balance status from cardiovascular and metabolic signals.',
    normalRange: '60-80% (well-hydrated)',
    clinicalSignificance: 'Affects all physiological systems, performance, and cognition.',
    whatItMeans: '<60% indicates dehydration risk - drink more fluids. >80% may suggest fluid retention or overhydration.'
  },
  stress_level: {
    name: 'Stress Load Index',
    description: 'Composite stress assessment from HRV, HR, BP, and circadian rhythm patterns.',
    normalRange: '0-3 (low), 3-6 (moderate)',
    clinicalSignificance: 'Chronic stress predictor and autonomic balance indicator.',
    whatItMeans: 'High stress (>6) increases cortisol, inflammation, and disease risk. Manage through relaxation, sleep, exercise.'
  },
  fatigue: {
    name: 'Fatigue Index',
    description: 'Recovery debt and energy depletion score from HRV, circadian, and metabolic markers.',
    normalRange: '0-3 (minimal fatigue)',
    clinicalSignificance: 'Overtraining, burnout, and illness susceptibility indicator.',
    whatItMeans: 'High fatigue (>6) suggests inadequate recovery. Prioritize sleep, reduce training load, address underlying health issues.'
  },
  bio_resilience_score: {
    name: 'Bio-Resilience Score',
    description: 'Overall adaptive capacity and physiological reserve combining HRV, stress, recovery, and metabolic health.',
    normalRange: '70-100 (high resilience)',
    clinicalSignificance: 'Comprehensive health and longevity predictor.',
    whatItMeans: 'Higher scores indicate better stress adaptation, faster recovery, and reduced disease risk. Improve through lifestyle optimization.'
  }
};

export const RISK_ASSESSMENT_EXPLANATIONS: Record<string, MetricExplanation> = {
  cardiovascular: {
    name: 'Cardiovascular Risk Score',
    description: 'Integrated risk assessment from BP, HR, HRV, cholesterol, and vascular health markers.',
    normalRange: '0-20% (low risk), 20-40% (moderate)',
    clinicalSignificance: '10-year probability of major cardiovascular event (heart attack, stroke).',
    whatItMeans: '>40% risk warrants aggressive preventive intervention. Modifiable through lifestyle, medication, and risk factor control.'
  },
  diabetes: {
    name: 'Diabetes Risk Score',
    description: 'Metabolic risk assessment from glucose, HbA1c, BMI, and family history patterns.',
    normalRange: '<20% (low risk)',
    clinicalSignificance: 'Prediabetes and type 2 diabetes development probability.',
    whatItMeans: 'High risk (>40%) requires lifestyle intervention and possible metformin therapy. Weight loss and exercise reduce risk by 58%.'
  },
  overall: {
    name: 'Overall Health Risk',
    description: 'Composite all-cause morbidity/mortality risk from vital signs, biomarkers, and resilience indices.',
    normalRange: '<30% (low risk)',
    clinicalSignificance: 'General health trajectory and disease burden prediction.',
    whatItMeans: 'Reflects cumulative impact of all measured health parameters. Guides preventive strategy prioritization.'
  },
  cardiac_risk: {
    name: 'Cardiac Risk',
    description: 'Specific heart disease risk from coronary artery disease indicators.',
    normalRange: '<10% (low)',
    clinicalSignificance: 'Myocardial infarction and heart failure probability.',
    whatItMeans: 'Elevated cardiac risk requires cardiology evaluation and aggressive lipid/BP management.'
  },
  metabolic_risk: {
    name: 'Metabolic Risk',
    description: 'Metabolic syndrome risk from glucose, lipids, BP, and waist circumference proxies.',
    normalRange: '<25% (low)',
    clinicalSignificance: 'Clusters cardiovascular disease, diabetes, and fatty liver risks.',
    whatItMeans: '≥3 of 5 criteria = metabolic syndrome. Increases CVD risk 2-fold, diabetes risk 5-fold.'
  }
};

export const RESEARCH_BIOMARKER_EXPLANATIONS: Record<string, MetricExplanation> = {
  hdcrp_inflammation: {
    name: 'High-Sensitivity CRP (Inflammation)',
    description: 'Systemic inflammation marker from acute-phase protein response.',
    normalRange: '<1 mg/L (low risk), 1-3 (moderate), >3 (high)',
    clinicalSignificance: 'Cardiovascular disease and chronic inflammation predictor.',
    whatItMeans: 'Persistent elevation indicates chronic inflammatory state - assess for infections, autoimmune disease, or metabolic syndrome.'
  },
  urea: {
    name: 'Blood Urea',
    description: 'Protein metabolism end-product, renal excretion marker.',
    normalRange: '7-20 mg/dL',
    clinicalSignificance: 'Kidney function proxy and protein metabolism indicator.',
    whatItMeans: 'High urea with normal creatinine may indicate dehydration or high protein intake. Elevated with high creatinine suggests kidney disease.'
  },
  calcium: {
    name: 'Serum Calcium',
    description: 'Essential mineral for bone health, muscle contraction, nerve signaling.',
    normalRange: '8.5-10.5 mg/dL',
    clinicalSignificance: 'Parathyroid function, bone metabolism, and electrolyte balance.',
    whatItMeans: 'Hypercalcemia (>10.5) may indicate hyperparathyroidism or malignancy. Hypocalcemia (<8.5) suggests vitamin D deficiency or hypoparathyroidism.'
  },
  kalium: {
    name: 'Potassium (Kalium)',
    description: 'Critical intracellular electrolyte for cardiac rhythm and muscle function.',
    normalRange: '3.5-5.0 mEq/L',
    clinicalSignificance: 'Cardiac arrhythmia risk and neuromuscular function.',
    whatItMeans: 'Hypokalemia (<3.5) causes weakness, arrhythmias. Hyperkalemia (>5.5) can cause fatal cardiac arrest.'
  },
  sodium: {
    name: 'Serum Sodium',
    description: 'Primary extracellular electrolyte maintaining fluid balance and blood pressure.',
    normalRange: '135-145 mEq/L',
    clinicalSignificance: 'Hydration status and kidney/hormone function.',
    whatItMeans: 'Hyponatremia (<135) causes confusion, seizures. Hypernatremia (>145) indicates severe dehydration or diabetes insipidus.'
  },
  stress_fatigue: {
    name: 'Stress-Fatigue Index',
    description: 'Behavioral and autonomic nervous system fusion metric.',
    normalRange: '0-30 Index units',
    clinicalSignificance: 'Burnout, overtraining, and adrenal dysfunction predictor.',
    whatItMeans: 'Combines physiological stress markers with fatigue symptoms. High scores (>25) warrant rest and stress management intervention.'
  },
  thermoregulatory_stress_index: {
    name: 'Thermoregulatory Stress Index (TSI)',
    description: 'Heat stress, fever, and thermal dysregulation assessment.',
    normalRange: '0-25 Index',
    clinicalSignificance: 'Infection, heat illness, and endocrine dysfunction detection.',
    whatItMeans: 'Elevated TSI may indicate fever, dehydration, hyperthyroidism, or environmental heat stress.'
  },
  cardiometabolic_risk_score: {
    name: 'Cardiometabolic Risk Score (CMRS)',
    description: 'Unified cardiovascular and metabolic disease risk assessment.',
    normalRange: '0-20 Score (low risk)',
    clinicalSignificance: 'Preventive health triage and intervention prioritization.',
    whatItMeans: 'Combines BP, glucose, lipids into single score. >15 requires intensive lifestyle and possibly pharmacologic intervention.'
  },
  inflammatory_load_index: {
    name: 'Inflammatory Load Index (ILI)',
    description: 'Chronic systemic inflammation burden from multiple markers.',
    normalRange: '0-15 Index',
    clinicalSignificance: 'Cancer, autoimmune disease, and accelerated aging predictor.',
    whatItMeans: 'High inflammatory load (>12) associated with increased mortality. Address through anti-inflammatory diet, exercise, sleep.'
  },
  recovery_index: {
    name: 'Recovery Index',
    description: 'Post-stress or post-illness recovery capacity assessment.',
    normalRange: '60-100 Index',
    clinicalSignificance: 'Rehabilitation progress and readiness to resume activity.',
    whatItMeans: 'Low recovery index (<60) indicates incomplete healing. Avoid intensive activity until recovery improves.'
  },
  frailty_fall_risk_index: {
    name: 'Frailty/Fall Risk Index',
    description: 'Geriatric vulnerability and fall probability assessment.',
    normalRange: '0-30 Index (lower is better)',
    clinicalSignificance: 'Hospitalization risk and loss of independence predictor.',
    whatItMeans: 'High frailty score (>20) requires fall prevention measures, strength training, nutrition optimization, and caregiver support.'
  },
  renal_stress_index: {
    name: 'Renal Stress Index (RSI)',
    description: 'Kidney health composite from creatinine, urea, electrolytes, and BP.',
    normalRange: '0-20 Index',
    clinicalSignificance: 'Chronic kidney disease progression and dialysis need predictor.',
    whatItMeans: 'Elevated RSI (>15) warrants nephrology referral. Monitor closely if diabetic or hypertensive.'
  },
  electrolyte_balance_index: {
    name: 'Electrolyte Balance Index (EBI)',
    description: 'Overall electrolyte homeostasis from Na, K, Ca, and acid-base status.',
    normalRange: '0-25 Index',
    clinicalSignificance: 'Dehydration, renal, and hormonal dysfunction indicator.',
    whatItMeans: 'Imbalanced electrolytes (EBI >20) can cause arrhythmias, weakness, confusion. Requires fluid and electrolyte correction.'
  },
  hepatic_stress_index: {
    name: 'Hepatic Stress Index (HSI)',
    description: 'Liver function composite from bilirubin, inflammation, and metabolic markers.',
    normalRange: '0-20 Index',
    clinicalSignificance: 'Liver disease, toxicity, and cirrhosis risk.',
    whatItMeans: 'Elevated HSI (>15) may indicate fatty liver, hepatitis, or medication toxicity. Avoid alcohol and hepatotoxic drugs.'
  }
};

// Unified lookup function
export function getMetricExplanation(metricKey: string, category?: 'vital' | 'biomarker' | 'bioresilience' | 'risk' | 'research'): MetricExplanation | null {
  const normalizedKey = metricKey.toLowerCase().replace(/\s+/g, '_').replace(/[:-]/g, '_');
  
  if (category === 'vital' || !category) {
    if (VITAL_SIGNS_EXPLANATIONS[normalizedKey]) return VITAL_SIGNS_EXPLANATIONS[normalizedKey];
  }
  if (category === 'biomarker' || !category) {
    if (BIOMARKER_EXPLANATIONS[normalizedKey]) return BIOMARKER_EXPLANATIONS[normalizedKey];
  }
  if (category === 'bioresilience' || !category) {
    if (BIO_RESILIENCE_EXPLANATIONS[normalizedKey]) return BIO_RESILIENCE_EXPLANATIONS[normalizedKey];
  }
  if (category === 'risk' || !category) {
    if (RISK_ASSESSMENT_EXPLANATIONS[normalizedKey]) return RISK_ASSESSMENT_EXPLANATIONS[normalizedKey];
  }
  if (category === 'research' || !category) {
    if (RESEARCH_BIOMARKER_EXPLANATIONS[normalizedKey]) return RESEARCH_BIOMARKER_EXPLANATIONS[normalizedKey];
  }
  
  return null;
}
