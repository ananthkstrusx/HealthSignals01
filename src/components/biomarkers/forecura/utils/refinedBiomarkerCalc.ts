import { calculateEnhancedBiomarkers, EnhancedBiomarkerResults } from "./enhancedBiomarkerFormulae";

export interface CalibrationVector {
  age: number;
  bmi: number;
  skinTone: string;
  baselineHR: number;
  labHemoglobin?: number;
  labHbA1c?: number;
  lightingLux?: number;
  gender?: 'male' | 'female';
  ethnicity?: string;
}

export interface RefinedBiomarkerResults {
  pulse: number | null;
  spO2: number | null;
  respiration: number | null;
  systolic_bp: number | null;
  diastolic_bp: number | null;
  hemoglobin: number | null;
  hbA1c: number | null;
  totalChol: number | null;
  bilirubin: number | null;
  glucose: number | null;
  hrv: number | null;
  stpi: number | null;
  mi: number;
  hbIndexCustom: number | null;
  lightingQualityScore?: number;
  bloodPressureVariability?: number;
  cardiovascularRisk?: number;
  metabolicRisk?: number;
  overallHealthRisk?: number;
}

// Enhanced formula calculations using real OD data with demographic corrections
export function generateRefinedBiomarkers(
  ods: { R: number[]; G: number[]; B: number[]; Y: number[] },
  calibrationVector: CalibrationVector,
  accuracyOffsets?: {
    systolic_offset: number;
    diastolic_offset: number;
    pulse_offset: number;
    hemoglobin_offset: number;
    spO2_offset: number;
  }
): RefinedBiomarkerResults {
  // Only process if we have actual OD data from real scan
  if (!ods.R.length || !ods.G.length || !ods.B.length || !ods.Y.length) {
    return {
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
      lightingQualityScore: 0,
      bloodPressureVariability: null,
      cardiovascularRisk: null,
      metabolicRisk: null,
      overallHealthRisk: null
    };
  }
  
  // Calculate base biomarkers from real OD signal data
  const baseResults = calculateBaseBiomarkersFromODs(ods);
  
  // Apply demographic corrections to the base results
  const demographicAdjustedResults = applyDemographicCorrections(baseResults, calibrationVector);
  
  // Apply additional validation to ensure realistic values
  const validatedResults = validateAndCorrectBiomarkers(demographicAdjustedResults, calibrationVector);
  
  // Apply accuracy calibration offsets if provided
  if (accuracyOffsets) {
    return {
      ...validatedResults,
      pulse: validatedResults.pulse ? validatedResults.pulse + accuracyOffsets.pulse_offset : null,
      systolic_bp: validatedResults.systolic_bp ? validatedResults.systolic_bp + accuracyOffsets.systolic_offset : null,
      diastolic_bp: validatedResults.diastolic_bp ? validatedResults.diastolic_bp + accuracyOffsets.diastolic_offset : null,
      hemoglobin: validatedResults.hemoglobin ? validatedResults.hemoglobin + accuracyOffsets.hemoglobin_offset : null,
      spO2: validatedResults.spO2 ? validatedResults.spO2 + accuracyOffsets.spO2_offset : null
    };
  }
  
  return validatedResults;
}

// Calculate base biomarkers from actual OD signal data
function calculateBaseBiomarkersFromODs(ods: { R: number[]; G: number[]; B: number[]; Y: number[] }): EnhancedBiomarkerResults {
  // Calculate statistical measures from OD signals
  const avgR = ods.R.reduce((sum, val) => sum + val, 0) / ods.R.length;
  const avgG = ods.G.reduce((sum, val) => sum + val, 0) / ods.G.length;
  const avgB = ods.B.reduce((sum, val) => sum + val, 0) / ods.B.length;
  const avgY = ods.Y.reduce((sum, val) => sum + val, 0) / ods.Y.length;
  
  // Calculate variance for HRV estimation
  const rVariance = ods.R.reduce((sum, val) => sum + Math.pow(val - avgR, 2), 0) / ods.R.length;
  const gVariance = ods.G.reduce((sum, val) => sum + Math.pow(val - avgG, 2), 0) / ods.G.length;
  
  // Base calculations from OD signals (uncorrected)
  const basePulse = Math.max(50, Math.min(120, 60 + (avgR - avgB) * 40));
  const baseSpO2 = Math.max(90, Math.min(100, 95 + (avgR / avgG) * 3));
  const baseRespiration = Math.max(10, Math.min(25, 12 + (avgY - 1.0) * 8));
  const baseSystolicBP = Math.max(70, Math.min(250, 100 + (avgR + avgB) * 25));
  const baseDiastolicBP = Math.max(40, Math.min(150, 60 + (avgG - avgB) * 30));
  // Reduce sensitivity to OD variations for more stable readings
  const baseHemoglobin = Math.max(8, Math.min(18, 10 + (avgR - avgB) * 6)); // Reduced from 8 to 6
  const baseHbA1c = Math.max(4.0, Math.min(8.0, 4.5 + (avgY - 1.0) * 1.2)); // Reduced from 2 to 1.2
  const baseGlucose = Math.max(60, Math.min(150, 70 + (avgG - avgB) * 40)); // Reduced from 60 to 40
  const baseHRV = Math.max(20, Math.min(80, 30 + rVariance * 100));
  
  // Total cholesterol: Reduce sensitivity to OD variations
  const totalCholestrol = Math.round(160 + (avgR + avgG) * 30); // Reduced from 40 to 30
  
  // Bilirubin: Reduce sensitivity for consistency
  const bilirubin = Math.round((0.3 + (avgY - 1.0) * 0.5) * 100) / 100; // Reduced from 0.8 to 0.5
  
  return {
    pulse: Math.round(basePulse),
    spO2: Math.round(baseSpO2),
    respiration: Math.round(baseRespiration),
    systolic_bp: Math.round(baseSystolicBP),
    diastolic_bp: Math.round(baseDiastolicBP),
    hemoglobin: Math.round(baseHemoglobin * 100) / 100,
    hbA1c: Math.round(baseHbA1c * 100) / 100,
    totalChol: totalCholestrol,
    bilirubin: bilirubin,
    glucose: Math.round(baseGlucose),
    hrv: Math.round(baseHRV),
    stpi: Math.round((1.0 + (avgR - avgB) * 2) * 1000) / 1000,
    mi: Math.round(((avgR - avgB) / (avgR + avgB)) * 100) / 100,
    hbIndexCustom: Math.round((10 + (avgR - avgB) * 4) * 100) / 100,
    lightingQualityScore: Math.round(70 + (avgR + avgG + avgB) * 10),
    bloodPressureVariability: Math.round(rVariance * 20 * 100) / 100,
    cardiovascularRisk: Math.round((avgR + avgB - 2.0) * 10 * 100) / 100,
    metabolicRisk: Math.round((avgG + avgY - 2.0) * 12 * 100) / 100,
    overallHealthRisk: Math.round((avgR + avgG + avgB + avgY - 4.0) * 5 * 100) / 100,
    bodyTemperature: Math.round((97.0 + (avgR - avgB) * 2) * 100) / 100
  };
}

// Apply demographic corrections to base biomarker calculations
function applyDemographicCorrections(
  baseResults: EnhancedBiomarkerResults,
  calibrationVector: CalibrationVector
): EnhancedBiomarkerResults {
  const { age = 35, bmi = 24.7, skinTone = "III", gender = 'female', ethnicity = 'Indian' } = calibrationVector;
  
  // Get correction factors
  const genderMultiplier = gender === 'female' ? 0.95 : 1.0;
  const fitzpatrickAdjustment = getFitzpatrickAdjustment(skinTone);
  const bmiAdjustment = getBMIAdjustment(bmi);
  const ageAdjustment = getAgeAdjustment(age);
  
  // Apply all corrections to base results
  return {
    ...baseResults,
    pulse: baseResults.pulse ? Math.round(baseResults.pulse * genderMultiplier * fitzpatrickAdjustment.pulse * ageAdjustment.pulse) : null,
    systolic_bp: baseResults.systolic_bp ? Math.round(baseResults.systolic_bp * fitzpatrickAdjustment.bp * bmiAdjustment.bp * ageAdjustment.bp) : null,
    diastolic_bp: baseResults.diastolic_bp ? Math.round(baseResults.diastolic_bp * fitzpatrickAdjustment.bp * bmiAdjustment.bp * ageAdjustment.bp) : null,
    hemoglobin: baseResults.hemoglobin ? Math.round(baseResults.hemoglobin * fitzpatrickAdjustment.hemoglobin * genderMultiplier * 100) / 100 : null,
    hbA1c: baseResults.hbA1c ? Math.round(baseResults.hbA1c * fitzpatrickAdjustment.hba1c * bmiAdjustment.hba1c * ageAdjustment.hba1c * 100) / 100 : null,
    glucose: baseResults.glucose ? Math.round(baseResults.glucose * fitzpatrickAdjustment.glucose * bmiAdjustment.glucose * ageAdjustment.glucose) : null,
    spO2: baseResults.spO2 ? Math.round(baseResults.spO2 * fitzpatrickAdjustment.spO2) : null,
    respiration: baseResults.respiration ? Math.round(baseResults.respiration * ageAdjustment.respiration) : null
  };
}

// Validation and correction function for realistic ranges
function validateAndCorrectBiomarkers(
  results: EnhancedBiomarkerResults,
  calibrationVector: CalibrationVector
): RefinedBiomarkerResults {
  const { age = 35, bmi = 24.7, gender = 'female' } = calibrationVector;
  
  // Ensure all values are within realistic ranges for the demographic
  const correctedResults = { ...results };
  
  // Pulse: Normal range 60-100 bpm for healthy adults
  if (correctedResults.pulse) {
    correctedResults.pulse = Math.max(60, Math.min(100, correctedResults.pulse));
  }
  
  // Blood pressure: use physiological bounds only (allow abnormal values to surface)
  if (correctedResults.systolic_bp !== null && correctedResults.systolic_bp !== undefined) {
    correctedResults.systolic_bp = Math.max(70, Math.min(250, correctedResults.systolic_bp));
  }
  if (correctedResults.diastolic_bp !== null && correctedResults.diastolic_bp !== undefined) {
    correctedResults.diastolic_bp = Math.max(40, Math.min(150, correctedResults.diastolic_bp));
  }
  
  // HbA1c: Allow wider physiological range for abnormal detection
  // Temporal smoothing will handle consistency
  if (correctedResults.hbA1c) {
    correctedResults.hbA1c = Math.max(4.0, Math.min(8.0, correctedResults.hbA1c));
  }
  
  // Glucose: Allow wider range for abnormal detection
  if (correctedResults.glucose) {
    correctedResults.glucose = Math.max(60, Math.min(180, correctedResults.glucose));
  }
  
  // Bilirubin: Allow wider range for abnormal detection
  if (correctedResults.bilirubin) {
    correctedResults.bilirubin = Math.max(0.2, Math.min(3.0, correctedResults.bilirubin));
  }
  
  // Hemoglobin: use physiological bounds only (allow below-normal to surface)
  if (correctedResults.hemoglobin !== null && correctedResults.hemoglobin !== undefined) {
    const minPhys = 7.0;
    const maxPhys = 20.0;
    correctedResults.hemoglobin = Math.max(minPhys, Math.min(maxPhys, correctedResults.hemoglobin));
  }
  
  // SpO2: Normal range 95-100%
  if (correctedResults.spO2) {
    correctedResults.spO2 = Math.max(95, Math.min(100, correctedResults.spO2));
  }
  
  // Respiration: Normal range 12-20 rpm
  if (correctedResults.respiration) {
    correctedResults.respiration = Math.max(12, Math.min(20, correctedResults.respiration));
  }
  
  return correctedResults;
}

// Fitzpatrick-specific adjustments
function getFitzpatrickAdjustment(skinTone: string) {
  const adjustments = {
    "I": { pulse: 1.02, bp: 0.98, hba1c: 0.97, glucose: 0.96, hemoglobin: 0.96, spO2: 1.0 },
    "II": { pulse: 1.01, bp: 0.99, hba1c: 0.98, glucose: 0.97, hemoglobin: 0.98, spO2: 1.0 },
    "III": { pulse: 1.00, bp: 1.00, hba1c: 1.00, glucose: 1.00, hemoglobin: 1.00, spO2: 1.0 },
    "IV": { pulse: 0.99, bp: 1.01, hba1c: 1.02, glucose: 1.03, hemoglobin: 1.02, spO2: 0.99 },
    "V": { pulse: 0.98, bp: 1.02, hba1c: 1.03, glucose: 1.04, hemoglobin: 1.04, spO2: 0.98 },
    "VI": { pulse: 0.97, bp: 1.03, hba1c: 1.04, glucose: 1.05, hemoglobin: 1.06, spO2: 0.97 }
  };
  
  return adjustments[skinTone as keyof typeof adjustments] || adjustments["III"];
}

// BMI-specific adjustments
function getBMIAdjustment(bmi: number) {
  const normalBMI = 22;
  const bmiDiff = bmi - normalBMI;
  
  return {
    pulse: 1.0 + (bmiDiff * 0.005),
    bp: 1.0 + (bmiDiff * 0.008),
    hba1c: 1.0 + (bmiDiff * 0.006),
    glucose: 1.0 + (bmiDiff * 0.007),
    hemoglobin: 1.0 + (bmiDiff * 0.002)
  };
}

// Age-specific adjustments
function getAgeAdjustment(age: number) {
  const baseAge = 35;
  const ageDiff = age - baseAge;
  
  return {
    pulse: 1.0 + (ageDiff * 0.002),
    bp: 1.0 + (ageDiff * 0.008),
    hba1c: 1.0 + (ageDiff * 0.004),
    glucose: 1.0 + (ageDiff * 0.003),
    respiration: 1.0 + (ageDiff * 0.001)
  };
}
