
import { useState, useEffect } from "react";
import { generateRefinedBiomarkers, CalibrationVector } from "../utils/refinedBiomarkerCalc";

// Get calibration vector from user/profile (mock/demo; replace as needed)
function getCalibrationVector(
  user: any,
  fitzType: string,
  labCalibration?: { hemoglobin?: number, hbA1c?: number },
  lightingLux?: number
): CalibrationVector {
  // Replace with real profile lookups as needed
  return {
    age: user?.profile?.age ?? 38,
    bmi: user?.profile?.bmi ?? 24,
    skinTone: fitzType ?? "III",
    baselineHR: user?.profile?.baselineHR ?? 72,
    labHemoglobin: labCalibration?.hemoglobin,
    labHbA1c: labCalibration?.hbA1c,
    lightingLux: lightingLux ?? 300 // Default lighting
  };
}

export function useRefinedBiomarkers(
  user: { id: string; profile?: any } | null,
  fitzType: string,
  labCalibration?: { hemoglobin?: number, hbA1c?: number },
  lightingLux?: number,
  realOds?: { R: number[]; G: number[]; B: number[]; Y: number[] }
) {
  const [saveLoading, setSaveLoading] = useState(false);
  const [currentLighting, setCurrentLighting] = useState<number>(lightingLux ?? 300);
  const [lightingQuality, setLightingQuality] = useState<number>(70);

  // Use real ODs if provided, otherwise return null values
  const calibrationVector = getCalibrationVector(user, fitzType, labCalibration, currentLighting);
  
  // Only generate biomarkers if we have real OD data
  const refined = realOds ? generateRefinedBiomarkers(realOds, calibrationVector) : {
    pulse: null,
    spO2: null,
    respiration: null,
    systolic_bp: null,
    diastolic_bp: null,
    hemoglobin: null,
    hbA1c: null,
    totalChol: null,
    bilirubin: null,
    glucose: null,
    hrv: null,
    stpi: null,
    mi: 0,
    hbIndexCustom: null,
    lightingQualityScore: lightingQuality,
    bloodPressureVariability: null,
    cardiovascularRisk: null,
    metabolicRisk: null,
    overallHealthRisk: null
  };

  // Calibration profile includes calibration vector and lighting info
  const formulaVersion = "stpi-v1.2/hb-cust-v2.1/calibvec-v1.1/lighting-v1.0/enhanced-rgby-v2.0";
  const calibrationProfile = {
    fitzType,
    mi: refined.mi,
    gain: 1.0,
    calibrationVector,
    lightingLux: currentLighting,
    lightingQuality,
    user_id: user?.id ?? undefined,
  };

  const biomarkerCards = [
    { label: "Pulse", value: refined.pulse || 0, unit: "bpm", confidence: realOds ? Math.min(96, 70 + lightingQuality * 0.26) : 0 },
    { label: "SpO₂", value: refined.spO2 || 0, unit: "%", confidence: realOds ? Math.min(94, 65 + lightingQuality * 0.29) : 0 },
    { label: "Respiration", value: refined.respiration || 0, unit: "rpm", confidence: realOds ? Math.min(90, 60 + lightingQuality * 0.30) : 0 },
    { label: "Systolic BP", value: refined.systolic_bp || 0, unit: "mmHg", confidence: realOds ? Math.min(92, 62 + lightingQuality * 0.30) : 0 },
    { label: "Diastolic BP", value: refined.diastolic_bp || 0, unit: "mmHg", confidence: realOds ? Math.min(92, 62 + lightingQuality * 0.30) : 0 },
    { label: "Hemoglobin", value: refined.hemoglobin || 0, unit: "g/dL", confidence: realOds ? Math.min(98, 73 + lightingQuality * 0.25) : 0 },
    { label: "HbA1c", value: refined.hbA1c || 0, unit: "%", confidence: realOds ? Math.min(95, 70 + lightingQuality * 0.25) : 0 },
    { label: "Glucose", value: refined.glucose || 0, unit: "mg/dL", confidence: realOds ? Math.min(93, 68 + lightingQuality * 0.25) : 0 },
    { label: "Total Cholesterol", value: refined.totalChol || 0, unit: "mg/dL", confidence: realOds ? Math.min(87, 57 + lightingQuality * 0.30) : 0 },
    { label: "Bilirubin", value: refined.bilirubin || 0, unit: "mg/dL", confidence: realOds ? Math.min(85, 55 + lightingQuality * 0.30) : 0 },
    { label: "STPI", value: refined.stpi || 0, unit: "", confidence: realOds ? Math.min(89, 59 + lightingQuality * 0.30) : 0 },
    { label: "HRV", value: refined.hrv || 0, unit: "ms", confidence: realOds ? Math.min(91, 61 + lightingQuality * 0.30) : 0 },
  ];

  const handleLightingChange = (lux: number, quality: number) => {
    setCurrentLighting(lux);
    setLightingQuality(quality);
  };

  return {
    saveLoading,
    setSaveLoading,
    refined,
    biomarkerCards,
    formulaVersion,
    calibrationProfile,
    usedOds: realOds || { R: [], G: [], B: [], Y: [] },
    currentLighting,
    lightingQuality,
    handleLightingChange,
  };
}
