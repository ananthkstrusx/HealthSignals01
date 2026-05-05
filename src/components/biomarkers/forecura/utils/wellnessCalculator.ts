
export function calculateWellnessScore(biomarkerData: any): number {
  let score = 100;
  
  // Heart rate assessment (ideal: 60-100 bpm)
  const heartRate = biomarkerData.pulse || biomarkerData.heart_rate;
  if (heartRate) {
    if (heartRate < 60 || heartRate > 100) score -= 8;
    if (heartRate < 50 || heartRate > 120) score -= 15;
  }
  
  // Blood pressure assessment (ideal: <120/80)
  const systolic = biomarkerData.systolic_bp;
  const diastolic = biomarkerData.diastolic_bp;
  if (systolic && diastolic) {
    if (systolic > 140 || diastolic > 90) score -= 12;
    if (systolic > 160 || diastolic > 100) score -= 20;
    if (systolic < 90 || diastolic < 60) score -= 10;
  }
  
  // SpO2 assessment (ideal: >95%)
  const spO2 = biomarkerData.spO2;
  if (spO2 && spO2 < 95) score -= 15;
  if (spO2 && spO2 < 90) score -= 25;
  
  // Cholesterol assessment (ideal: <200 mg/dL)
  const cholesterol = biomarkerData.totalChol || biomarkerData.total_cholesterol;
  if (cholesterol) {
    if (cholesterol > 200) score -= 8;
    if (cholesterol > 240) score -= 15;
  }
  
  // Blood glucose assessment (ideal: 70-100 mg/dL)
  const glucose = biomarkerData.glucose || biomarkerData.blood_glucose;
  if (glucose) {
    if (glucose > 100) score -= 6;
    if (glucose > 126) score -= 12;
    if (glucose < 70) score -= 10;
  }
  
  // HbA1c assessment (ideal: <5.7%)
  const hbA1c = biomarkerData.hbA1c;
  if (hbA1c) {
    if (parseFloat(hbA1c) > 5.7) score -= 10;
    if (parseFloat(hbA1c) > 6.4) score -= 18;
  }
  
  // Hemoglobin assessment (ideal: 12-17 g/dL)
  const hemoglobin = biomarkerData.hemoglobin;
  if (hemoglobin) {
    const hb = parseFloat(hemoglobin);
    if (hb < 12 || hb > 17) score -= 8;
    if (hb < 10 || hb > 19) score -= 15;
  }
  
  // Stress level assessment (ideal: <5/10)
  const stressLevel = biomarkerData.stress_level;
  if (stressLevel) {
    if (stressLevel > 5) score -= 10;
    if (stressLevel > 8) score -= 18;
  }
  
  // Ensure score doesn't go below 0
  return Math.max(Math.round(score), 0);
}
