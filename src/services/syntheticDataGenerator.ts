
import { BiomarkerReading } from '@/hooks/biomarkers/types';

export interface SyntheticDataGeneratorOptions {
  includeVitals?: boolean;
  includeBiomarkers?: boolean;
  includeRiskScores?: boolean;
  fitzpatrickType?: string;
  includeNcdConditions?: boolean;
  includeEnhancedBiomarkers?: boolean;
}

// Enhanced global ethnicity distribution with realistic weighting
const ETHNICITY_WEIGHTS = {
  'South Asian': 6.0, // India, Pakistan, Bangladesh
  'East Asian': 5.0, // China, Japan, Korea
  'Caucasian': 4.0, // Europe, North America
  'African': 3.5, // Sub-Saharan Africa
  'Hispanic/Latino': 3.0, // Latin America
  'African American': 2.5, // US-specific
  'Southeast Asian': 2.5, // Indonesia, Philippines, Thailand
  'Middle Eastern': 2.0, // Arab countries, Iran, Turkey
  'Native American': 1.0, // Indigenous populations
  'Pacific Islander': 0.5, // Oceania
  'Mixed Ethnicity': 2.0 // Growing mixed population
};

// Enhanced ethnicity-specific biomarker adjustments with comprehensive biomarkers
const ETHNICITY_BIOMARKER_ADJUSTMENTS = {
  'South Asian': {
    hemoglobin: 0.90, // Higher anemia prevalence
    bloodGlucose: 1.18, // Highest diabetes risk
    totalCholesterol: 1.12,
    hbA1c: 1.15, // Highest diabetes prevalence
    bloodPressure: { systolic: 1.08, diastolic: 1.06 },
    bilirubin: 1.06,
    inflammation: 1.10,
    triglycerides: 1.20,
    ldlCholesterol: 1.15,
    hdlCholesterol: 0.85,
    creatinine: 1.02
  },
  'East Asian': {
    hemoglobin: 0.94,
    bloodGlucose: 1.08,
    totalCholesterol: 0.95,
    hbA1c: 1.04,
    bloodPressure: { systolic: 1.02, diastolic: 1.01 },
    bilirubin: 0.98,
    inflammation: 0.95,
    triglycerides: 0.92,
    ldlCholesterol: 0.90,
    hdlCholesterol: 1.05,
    creatinine: 0.95
  },
  'Caucasian': {
    hemoglobin: 1.0,
    bloodGlucose: 1.0,
    totalCholesterol: 1.0,
    hbA1c: 1.0,
    bloodPressure: { systolic: 1.0, diastolic: 1.0 },
    bilirubin: 1.0,
    inflammation: 1.0,
    triglycerides: 1.0,
    ldlCholesterol: 1.0,
    hdlCholesterol: 1.0,
    creatinine: 1.0
  },
  'African': {
    hemoglobin: 0.93,
    bloodGlucose: 1.10,
    totalCholesterol: 0.96,
    hbA1c: 1.06,
    bloodPressure: { systolic: 1.15, diastolic: 1.10 },
    bilirubin: 1.12,
    inflammation: 1.08,
    triglycerides: 1.05,
    ldlCholesterol: 0.92,
    hdlCholesterol: 1.08,
    creatinine: 1.08
  },
  'African American': {
    hemoglobin: 0.92,
    bloodGlucose: 1.14,
    totalCholesterol: 0.98,
    hbA1c: 1.10,
    bloodPressure: { systolic: 1.18, diastolic: 1.12 },
    bilirubin: 1.10,
    inflammation: 1.06,
    triglycerides: 1.08,
    ldlCholesterol: 0.94,
    hdlCholesterol: 1.10,
    creatinine: 1.12
  },
  'Hispanic/Latino': {
    hemoglobin: 0.96,
    bloodGlucose: 1.12,
    totalCholesterol: 1.04,
    hbA1c: 1.08,
    bloodPressure: { systolic: 1.06, diastolic: 1.04 },
    bilirubin: 1.02,
    inflammation: 1.04,
    triglycerides: 1.15,
    ldlCholesterol: 1.08,
    hdlCholesterol: 0.92,
    creatinine: 1.03
  },
  'Southeast Asian': {
    hemoglobin: 0.91,
    bloodGlucose: 1.15,
    totalCholesterol: 1.02,
    hbA1c: 1.12,
    bloodPressure: { systolic: 1.05, diastolic: 1.03 },
    bilirubin: 1.04,
    inflammation: 1.06,
    triglycerides: 1.12,
    ldlCholesterol: 1.05,
    hdlCholesterol: 0.90,
    creatinine: 0.98
  },
  'Middle Eastern': {
    hemoglobin: 0.88, // High iron deficiency
    bloodGlucose: 1.16,
    totalCholesterol: 1.08,
    hbA1c: 1.14,
    bloodPressure: { systolic: 1.10, diastolic: 1.07 },
    bilirubin: 1.06,
    inflammation: 1.08,
    triglycerides: 1.18,
    ldlCholesterol: 1.12,
    hdlCholesterol: 0.88,
    creatinine: 1.04
  },
  'Native American': {
    hemoglobin: 0.94,
    bloodGlucose: 1.20, // Highest diabetes risk
    totalCholesterol: 1.06,
    hbA1c: 1.18,
    bloodPressure: { systolic: 1.08, diastolic: 1.06 },
    bilirubin: 1.03,
    inflammation: 1.06,
    triglycerides: 1.25,
    ldlCholesterol: 1.10,
    hdlCholesterol: 0.82,
    creatinine: 1.06
  },
  'Pacific Islander': {
    hemoglobin: 0.95,
    bloodGlucose: 1.17,
    totalCholesterol: 1.10,
    hbA1c: 1.16,
    bloodPressure: { systolic: 1.12, diastolic: 1.08 },
    bilirubin: 1.05,
    inflammation: 1.07,
    triglycerides: 1.22,
    ldlCholesterol: 1.14,
    hdlCholesterol: 0.86,
    creatinine: 1.05
  },
  'Mixed Ethnicity': {
    hemoglobin: 0.96,
    bloodGlucose: 1.08,
    totalCholesterol: 1.02,
    hbA1c: 1.05,
    bloodPressure: { systolic: 1.04, diastolic: 1.03 },
    bilirubin: 1.02,
    inflammation: 1.03,
    triglycerides: 1.06,
    ldlCholesterol: 1.02,
    hdlCholesterol: 0.96,
    creatinine: 1.01
  }
};

// NCD (Non-Communicable Disease) condition adjustments
const NCD_CONDITION_ADJUSTMENTS = {
  'diabetes_type2': {
    hbA1c: { adjustment: 2.5, variance: 0.8 }, // High HbA1c (7-10%)
    bloodGlucose: { adjustment: 80, variance: 30 }, // 160-240 mg/dL
    triglycerides: { adjustment: 100, variance: 40 },
    hdlCholesterol: { adjustment: -15, variance: 8 }
  },
  'diabetes_type1': {
    hbA1c: { adjustment: 1.8, variance: 0.6 }, // 6.3-8.1%
    bloodGlucose: { adjustment: 120, variance: 50 },
    triglycerides: { adjustment: 20, variance: 15 }
  },
  'anemia_iron_deficiency': {
    hemoglobin: { adjustment: -4.5, variance: 1.5 }, // Low hemoglobin (7.5-11.5 g/dL)
    hematocrit: { adjustment: -8, variance: 3 }
  },
  'anemia_chronic_disease': {
    hemoglobin: { adjustment: -3.2, variance: 1.2 }, // 8.8-12.8 g/dL
    hematocrit: { adjustment: -6, variance: 2.5 },
    inflammation: { adjustment: 2.0, variance: 0.8 }
  },
  'hypertension': {
    systolicBP: { adjustment: 30, variance: 10 }, // +30 mmHg
    diastolicBP: { adjustment: 20, variance: 8 }, // +20 mmHg
    creatinine: { adjustment: 0.3, variance: 0.15 }
  },
  'cardiovascular_disease': {
    totalCholesterol: { adjustment: 40, variance: 20 },
    ldlCholesterol: { adjustment: 35, variance: 15 },
    hdlCholesterol: { adjustment: -8, variance: 5 },
    triglycerides: { adjustment: 80, variance: 30 }
  },
  'chronic_kidney_disease': {
    creatinine: { adjustment: 1.2, variance: 0.5 }, // 1.8-2.8 mg/dL
    hemoglobin: { adjustment: -2.5, variance: 1.0 },
    hematocrit: { adjustment: -5, variance: 2 }
  }
};

function selectEthnicityByWeight(): string {
  const ethnicities = Object.keys(ETHNICITY_WEIGHTS);
  const weights = Object.values(ETHNICITY_WEIGHTS);
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  
  let random = Math.random() * totalWeight;
  
  for (let i = 0; i < ethnicities.length; i++) {
    random -= weights[i];
    if (random <= 0) {
      return ethnicities[i];
    }
  }
  
  return ethnicities[0]; // Fallback
}

function applyEthnicityAdjustments(baseValue: number, adjustment: number, variance: number = 0.1): number {
  const adjustedValue = baseValue * adjustment;
  const varianceAmount = adjustedValue * variance * (Math.random() * 2 - 1);
  return Math.max(0, adjustedValue + varianceAmount);
}

export function generateSyntheticBiomarkerData(options: SyntheticDataGeneratorOptions = {}): any {
  const {
    includeVitals = true,
    includeBiomarkers = true,
    includeRiskScores = true,
    fitzpatrickType,
    includeNcdConditions = true,
    includeEnhancedBiomarkers = true
  } = options;

  // Enhanced age distribution with realistic demographics
  const ageRanges = [
    { min: 18, max: 24, weight: 0.12 },
    { min: 25, max: 34, weight: 0.18 },
    { min: 35, max: 44, weight: 0.20 },
    { min: 45, max: 54, weight: 0.18 },
    { min: 55, max: 64, weight: 0.15 },
    { min: 65, max: 69, weight: 0.08 },
    { min: 70, max: 75, weight: 0.06 },
    { min: 76, max: 82, weight: 0.03 }
  ];
  
  const randomAge = Math.random();
  let cumulativeWeight = 0;
  let selectedRange = ageRanges[2];
  
  for (const range of ageRanges) {
    cumulativeWeight += range.weight;
    if (randomAge <= cumulativeWeight) {
      selectedRange = range;
      break;
    }
  }
  
  const age = Math.floor(Math.random() * (selectedRange.max - selectedRange.min + 1)) + selectedRange.min;
  
  // Select ethnicity based on enhanced global distribution
  const selectedEthnicity = selectEthnicityByWeight();
  const adjustments = ETHNICITY_BIOMARKER_ADJUSTMENTS[selectedEthnicity as keyof typeof ETHNICITY_BIOMARKER_ADJUSTMENTS] || ETHNICITY_BIOMARKER_ADJUSTMENTS['Caucasian'];

  // Gender distribution
  const genders = ['male', 'female', 'other'];
  const genderWeights = [0.48, 0.49, 0.03];
  let genderRandom = Math.random();
  let genderIndex = 0;
  let genderCumulative = 0;
  
  for (let i = 0; i < genderWeights.length; i++) {
    genderCumulative += genderWeights[i];
    if (genderRandom <= genderCumulative) {
      genderIndex = i;
      break;
    }
  }
  
  const gender = genders[genderIndex];

  // NCD conditions assignment (30% chance)
  const ncdConditions: string[] = [];
  if (includeNcdConditions && Math.random() < 0.3) {
    const possibleConditions = [
      'diabetes_type2', 'diabetes_type1', 'anemia_iron_deficiency', 
      'anemia_chronic_disease', 'hypertension', 'cardiovascular_disease', 
      'chronic_kidney_disease'
    ];
    
    let conditionProbability = 0.15;
    if (age >= 45) conditionProbability = 0.25;
    if (age >= 65) conditionProbability = 0.4;
    
    possibleConditions.forEach(condition => {
      if (Math.random() < conditionProbability) {
        ncdConditions.push(condition);
      }
    });
  }
  
  // Enhanced base biomarkers
  const baseHemoglobin = 12 + Math.random() * 4; // 12-16 g/dL
  const baseGlucose = 80 + Math.random() * 40; // 80-120 mg/dL
  const baseCholesterol = 160 + Math.random() * 80; // 160-240 mg/dL
  const baseHbA1c = 4.5 + Math.random() * 2.5; // 4.5-7.0%
  const baseSystolic = 110 + Math.random() * 30; // 110-140 mmHg
  const baseDiastolic = 70 + Math.random() * 20; // 70-90 mmHg
  const baseBilirubin = 0.2 + Math.random() * 1.0; // 0.2-1.2 mg/dL
  const baseTriglycerides = 50 + Math.random() * 100; // 50-150 mg/dL
  const baseLdlCholesterol = 70 + Math.random() * 80; // 70-150 mg/dL
  const baseHdlCholesterol = 35 + Math.random() * 40; // 35-75 mg/dL
  const baseCreatinine = 0.6 + Math.random() * 0.8; // 0.6-1.4 mg/dL

  // Apply ethnicity-specific adjustments
  let adjustedBiomarkers = {
    hemoglobin: applyEthnicityAdjustments(baseHemoglobin, adjustments.hemoglobin),
    bloodGlucose: applyEthnicityAdjustments(baseGlucose, adjustments.bloodGlucose),
    totalCholesterol: applyEthnicityAdjustments(baseCholesterol, adjustments.totalCholesterol),
    hbA1c: applyEthnicityAdjustments(baseHbA1c, adjustments.hbA1c),
    systolicBP: applyEthnicityAdjustments(baseSystolic, adjustments.bloodPressure.systolic),
    diastolicBP: applyEthnicityAdjustments(baseDiastolic, adjustments.bloodPressure.diastolic),
    bilirubin: applyEthnicityAdjustments(baseBilirubin, adjustments.bilirubin),
    inflammation: applyEthnicityAdjustments(2.5, adjustments.inflammation),
    triglycerides: applyEthnicityAdjustments(baseTriglycerides, adjustments.triglycerides),
    ldlCholesterol: applyEthnicityAdjustments(baseLdlCholesterol, adjustments.ldlCholesterol),
    hdlCholesterol: applyEthnicityAdjustments(baseHdlCholesterol, adjustments.hdlCholesterol),
    creatinine: applyEthnicityAdjustments(baseCreatinine, adjustments.creatinine)
  };

  // Apply NCD condition adjustments
  ncdConditions.forEach(condition => {
    const conditionAdjustments = NCD_CONDITION_ADJUSTMENTS[condition as keyof typeof NCD_CONDITION_ADJUSTMENTS];
    if (conditionAdjustments) {
      Object.keys(conditionAdjustments).forEach(biomarker => {
        if (adjustedBiomarkers[biomarker as keyof typeof adjustedBiomarkers] !== undefined) {
          const adjustment = conditionAdjustments[biomarker as keyof typeof conditionAdjustments] as any;
          const currentValue = adjustedBiomarkers[biomarker as keyof typeof adjustedBiomarkers] as number;
          adjustedBiomarkers[biomarker as keyof typeof adjustedBiomarkers] = Math.max(0, currentValue + adjustment.adjustment + (Math.random() * 2 - 1) * adjustment.variance);
        }
      });
    }
  });

  const syntheticData: any = {
    age,
    ethnicity: selectedEthnicity,
    gender,
    ncdConditions,
    fitzpatrickType: fitzpatrickType || ['I', 'II', 'III', 'IV', 'V', 'VI'][Math.floor(Math.random() * 6)],
  };

  if (includeVitals) {
    syntheticData.vitals = {
      heartRate: Math.floor(60 + Math.random() * 40),
      bloodPressure: {
        systolic: Math.round(adjustedBiomarkers.systolicBP),
        diastolic: Math.round(adjustedBiomarkers.diastolicBP)
      },
      respirationRate: Math.floor(12 + Math.random() * 8),
      spO2: Math.floor(95 + Math.random() * 5),
      temperature: 97 + Math.random() * 2,
      hrv: Math.floor(30 + Math.random() * 40)
    };
  }

  if (includeBiomarkers) {
    const biomarkerData: any = {
      hemoglobin: Number(adjustedBiomarkers.hemoglobin.toFixed(1)),
      hematocrit: Number((adjustedBiomarkers.hemoglobin * 3).toFixed(1)),
      bloodGlucose: Math.round(adjustedBiomarkers.bloodGlucose),
      totalCholesterol: Math.round(adjustedBiomarkers.totalCholesterol),
      hbA1c: Number(adjustedBiomarkers.hbA1c.toFixed(1)),
      bilirubin: Number(adjustedBiomarkers.bilirubin.toFixed(2)),
      hydration: 60 + Math.random() * 20
    };

    if (includeEnhancedBiomarkers) {
      biomarkerData.triglycerides = Math.round(adjustedBiomarkers.triglycerides);
      biomarkerData.ldlCholesterol = Math.round(adjustedBiomarkers.ldlCholesterol);
      biomarkerData.hdlCholesterol = Math.round(adjustedBiomarkers.hdlCholesterol);
      biomarkerData.creatinine = Number(adjustedBiomarkers.creatinine.toFixed(2));
      biomarkerData.albumin = Number((3.5 + Math.random() * 1.5).toFixed(1)); // 3.5-5.0 g/dL
      biomarkerData.bloodUreaNitrogen = Math.floor(7 + Math.random() * 15); // 7-22 mg/dL
    }

    syntheticData.biomarkers = biomarkerData;
  }

  if (includeRiskScores) {
    // Enhanced risk calculation with NCD conditions
    let baseCardioRisk = Math.min(100, (adjustedBiomarkers.systolicBP - 120) * 2 + (adjustedBiomarkers.totalCholesterol - 200) * 0.3);
    let baseDiabetesRisk = Math.min(100, (adjustedBiomarkers.bloodGlucose - 100) * 1.5 + (adjustedBiomarkers.hbA1c - 5.5) * 10);
    let anemiaRisk = Math.max(0, (14 - adjustedBiomarkers.hemoglobin) * 15);
    let kidneyRisk = Math.max(0, (adjustedBiomarkers.creatinine - 1.0) * 50);

    // Adjust risks based on NCD conditions
    ncdConditions.forEach(condition => {
      switch (condition) {
        case 'diabetes_type2':
        case 'diabetes_type1':
          baseDiabetesRisk = Math.min(100, baseDiabetesRisk + 40);
          baseCardioRisk = Math.min(100, baseCardioRisk + 20);
          break;
        case 'anemia_iron_deficiency':
        case 'anemia_chronic_disease':
          anemiaRisk = Math.min(100, anemiaRisk + 50);
          break;
        case 'cardiovascular_disease':
          baseCardioRisk = Math.min(100, baseCardioRisk + 45);
          break;
        case 'chronic_kidney_disease':
          kidneyRisk = Math.min(100, kidneyRisk + 60);
          baseCardioRisk = Math.min(100, baseCardioRisk + 30);
          break;
        case 'hypertension':
          baseCardioRisk = Math.min(100, baseCardioRisk + 25);
          break;
      }
    });
    
    syntheticData.riskScores = {
      cardiovascular: Math.max(0, Math.round(baseCardioRisk)),
      diabetes: Math.max(0, Math.round(baseDiabetesRisk)),
      anemia: Math.max(0, Math.round(anemiaRisk)),
      kidney: Math.max(0, Math.round(kidneyRisk)),
      stress: Math.floor(Math.random() * 50),
      overall: Math.floor(Math.random() * 30) + Math.round((baseCardioRisk + baseDiabetesRisk) / 4)
    };
  }

  return syntheticData;
}
