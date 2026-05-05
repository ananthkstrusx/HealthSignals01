
import { useMemo } from 'react';
import type { BiomarkerReading } from './types';

export const useWellnessCalculator = (latestReading: BiomarkerReading | null) => {
  const wellnessScore = useMemo(() => {
    if (!latestReading) return 75;

    // Calculate from biomarkers and vitals
    const biomarkers = latestReading.biomarkers || {};
    const vitals = latestReading.vitals || {};
    let score = 100;
    
    // Heart rate (ideal: 60-80)
    const heartRate = vitals.heart_rate || biomarkers.heart_rate;
    if (heartRate) {
      if (heartRate < 60 || heartRate > 80) score -= 5;
      if (heartRate < 50 || heartRate > 100) score -= 10;
    }
    
    // Blood pressure (ideal: 120/80)
    const systolic = vitals.systolic_bp || biomarkers.systolic_bp;
    const diastolic = vitals.diastolic_bp || biomarkers.diastolic_bp;
    if (systolic && diastolic) {
      if (systolic > 140 || diastolic > 90) score -= 10;
      if (systolic > 160 || diastolic > 100) score -= 15;
      if (systolic < 90 || diastolic < 60) score -= 8;
    }
    
    // SpO2 (ideal: >95%)
    const spO2 = vitals.oxygen_saturation || biomarkers.spO2;
    if (spO2 && spO2 < 95) score -= 10;
    
    // Cholesterol (ideal: <200)
    const cholesterol = biomarkers.total_cholesterol;
    if (cholesterol && cholesterol > 200) score -= 8;
    if (cholesterol && cholesterol > 240) score -= 12;
    
    // Blood glucose (ideal: 80-100 fasting, <140 post-prandial)
    const glucose = biomarkers.blood_glucose;
    if (glucose) {
      if (glucose > 140) score -= 8;
      if (glucose > 180) score -= 15;
      if (glucose < 70) score -= 10;
    }
    
    // HbA1c (ideal: <5.7%)
    const hbA1c = biomarkers.hbA1c;
    if (hbA1c) {
      if (hbA1c > 5.7) score -= 8;
      if (hbA1c > 6.4) score -= 15;
    }
    
    // Stress level
    const stress = biomarkers.stress_level;
    if (stress) {
      if (stress > 30) score -= 5;
      if (stress > 50) score -= 10;
    }
    
    return Math.max(score, 0);
  }, [latestReading]);

  return { wellnessScore };
};
