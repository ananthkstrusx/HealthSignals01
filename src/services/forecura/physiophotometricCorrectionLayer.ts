/**
 * FORECURA PHYSIOPHOTOMETRIC CORRECTION LAYER (PCL)
 * 
 * Post-processing calibration node that dynamically adjusts predictions based on:
 * - User phenotype (skin tone, BMI, ethnicity)
 * - Environmental context (lighting, distance, exposure, color temperature)
 * - Physiological feedback (signal quality, HRV, perfusion index)
 */

export interface PCLContext {
  // Phenotype factors
  fitzpatrickType: number; // 1-6
  bmi: number;
  ethnicity: EthnicityType;
  age?: number;
  
  // Environmental factors
  lightingQualityIndex: number; // 0-1, where 1 is optimal
  colorTemperature: number; // Kelvin (e.g., 5000K)
  distance?: number; // cm from camera
  exposure?: number; // 0-1
  
  // Physiological signals
  hrvInstant?: number; // Current HRV reading
  hrvMean?: number; // Baseline HRV (0.2-0.8 typical)
  temperature?: number; // Skin surface temp (°C)
  motionIndex: number; // 0-1, optical flow magnitude
  hydration?: number; // 0-1 proxy from reflectance
  vascularPulsatilityQuality?: number; // 0-1, rPPG signal quality
  perfusionIndex?: number; // 0-1
}

export type EthnicityType = 
  | "African" 
  | "Asian" 
  | "Caucasian" 
  | "Hispanic" 
  | "Latin" 
  | "Middle Eastern"
  | "Other";

export type BiomarkerType = "HR" | "HbA1c" | "Bilirubin" | "SpO2" | "BP_Systolic" | "BP_Diastolic" | "Hemoglobin";

export interface CorrectionCoefficients {
  HR: {
    lightingQuality: number;
    hrvVariance: number;
    temperature: number;
    motion: number;
  };
  HbA1c: {
    fitzpatrick: number;
    lightingQuality: number;
    bmi: number;
    vascularPulsatility: number;
    ethnicity: number;
  };
  Bilirubin: {
    fitzpatrick: number;
    lightingQuality: number;
    hydration: number;
    colorTemperature: number;
  };
}

// Default coefficients from research
const DEFAULT_COEFFICIENTS: CorrectionCoefficients = {
  HR: {
    lightingQuality: 0.12,
    hrvVariance: 0.08,
    temperature: 0.04,
    motion: 0.10,
  },
  HbA1c: {
    fitzpatrick: 0.08,
    lightingQuality: 0.10,
    bmi: 0.05,
    vascularPulsatility: 0.07,
    ethnicity: 0.04,
  },
  Bilirubin: {
    fitzpatrick: 0.10,
    lightingQuality: 0.15,
    hydration: 0.05,
    colorTemperature: 0.03,
  },
};

/**
 * Calculate ethnicity bias for HbA1c correction
 */
function calculateEthnicityBias(ethnicity: EthnicityType): number {
  const biasMap: Record<EthnicityType, number> = {
    "African": 0.04,
    "Asian": 0.04,
    "Caucasian": 0.00,
    "Hispanic": -0.03,
    "Latin": -0.03,
    "Middle Eastern": 0.02,
    "Other": 0.00,
  };
  return biasMap[ethnicity] || 0;
}

/**
 * Heart Rate Correction Formula
 * Corrects for motion noise, skin reflectivity, and frame-rate distortion
 * 
 * HR_corr = HR_raw × [1 - γ₁(1-LQI) - γ₂|HRV_inst - HRV_mean| + γ₃(Temp-33)/5 - γ₄(Motion)]
 */
export function correctHeartRate(
  rawHR: number,
  context: PCLContext,
  coeffs = DEFAULT_COEFFICIENTS.HR
): number {
  const {
    lightingQualityIndex: LQI,
    hrvInstant = 0.5,
    hrvMean = 0.5,
    temperature = 33,
    motionIndex,
  } = context;

  const adjustment = 
    1 
    - coeffs.lightingQuality * (1 - LQI)
    - coeffs.hrvVariance * Math.abs(hrvInstant - hrvMean)
    + coeffs.temperature * ((temperature - 33) / 5)
    - coeffs.motion * motionIndex;

  const correctedHR = rawHR * adjustment;
  
  // Physiological bounds: 40-200 bpm
  return Math.max(40, Math.min(200, correctedHR));
}

/**
 * HbA1c Correction Formula (Refined for Forecura)
 * Integrates melanin compensation, ethnicity bias, and rPPG vascular quality
 * 
 * HbA1c_corr = HbA1c_raw × [1 - α₁(F-3)/3 - α₂(1-LQI) + α₃(BMI-25)/25 + α₄(1-VPQ) + α₅(EthnicBias)]
 */
export function correctHbA1c(
  rawHbA1c: number,
  context: PCLContext,
  coeffs = DEFAULT_COEFFICIENTS.HbA1c
): number {
  const {
    fitzpatrickType: F,
    lightingQualityIndex: LQI,
    bmi,
    vascularPulsatilityQuality: VPQ = 0.8,
    ethnicity,
  } = context;

  const ethnicBias = calculateEthnicityBias(ethnicity);

  const adjustment =
    1
    - coeffs.fitzpatrick * ((F - 3) / 3)
    - coeffs.lightingQuality * (1 - LQI)
    + coeffs.bmi * ((bmi - 25) / 25)
    + coeffs.vascularPulsatility * (1 - VPQ)
    + coeffs.ethnicity * ethnicBias;

  const correctedHbA1c = rawHbA1c * adjustment;

  // Physiological bounds: 3.0-15.0%
  return Math.max(3.0, Math.min(15.0, correctedHbA1c));
}

/**
 * Bilirubin Correction Formula (Optical-Skin Reflectance Model)
 * Introduces chromatic and hydration factors
 * 
 * Bilirubin_corr = Bilirubin_raw × [1 - δ₁(F-3)/3 - δ₂(1-LQI) + δ₃(Hydration-0.5) + δ₄(ColorTemp-5000)/1000]
 */
export function correctBilirubin(
  rawBilirubin: number,
  context: PCLContext,
  coeffs = DEFAULT_COEFFICIENTS.Bilirubin
): number {
  const {
    fitzpatrickType: F,
    lightingQualityIndex: LQI,
    hydration = 0.5,
    colorTemperature,
  } = context;

  const adjustment =
    1
    - coeffs.fitzpatrick * ((F - 3) / 3)
    - coeffs.lightingQuality * (1 - LQI)
    + coeffs.hydration * (hydration - 0.5)
    + coeffs.colorTemperature * ((colorTemperature - 5000) / 1000);

  const correctedBilirubin = rawBilirubin * adjustment;

  // Physiological bounds: 0.1-20.0 mg/dL
  return Math.max(0.1, Math.min(20.0, correctedBilirubin));
}

/**
 * Generic biomarker correction dispatcher
 */
export function correctBiomarker(
  rawValue: number,
  biomarker: BiomarkerType,
  context: PCLContext,
  coefficients = DEFAULT_COEFFICIENTS
): number {
  switch (biomarker) {
    case "HR":
      return correctHeartRate(rawValue, context, coefficients.HR);
    
    case "HbA1c":
      return correctHbA1c(rawValue, context, coefficients.HbA1c);
    
    case "Bilirubin":
      return correctBilirubin(rawValue, context, coefficients.Bilirubin);
    
    // For biomarkers without specific correction formulas, apply basic lighting correction
    default:
      const basicAdjustment = 1 - 0.10 * (1 - context.lightingQualityIndex);
      return rawValue * basicAdjustment;
  }
}

/**
 * Batch correction for multiple biomarkers
 */
export function correctBiomarkers(
  rawBiomarkers: Partial<Record<BiomarkerType, number>>,
  context: PCLContext,
  coefficients = DEFAULT_COEFFICIENTS
): Partial<Record<BiomarkerType, number>> {
  const corrected: Partial<Record<BiomarkerType, number>> = {};

  for (const [biomarker, value] of Object.entries(rawBiomarkers)) {
    if (value !== undefined && value !== null) {
      corrected[biomarker as BiomarkerType] = correctBiomarker(
        value,
        biomarker as BiomarkerType,
        context,
        coefficients
      );
    }
  }

  return corrected;
}

/**
 * Calculate correction metadata for transparency
 */
export interface CorrectionMetadata {
  appliedCorrections: {
    biomarker: string;
    rawValue: number;
    correctedValue: number;
    adjustmentFactor: number;
    appliedFactors: string[];
  }[];
  contextSnapshot: Partial<PCLContext>;
  timestamp: string;
}

export function generateCorrectionMetadata(
  rawBiomarkers: Partial<Record<BiomarkerType, number>>,
  correctedBiomarkers: Partial<Record<BiomarkerType, number>>,
  context: PCLContext
): CorrectionMetadata {
  const appliedCorrections = [];

  for (const biomarker of Object.keys(rawBiomarkers) as BiomarkerType[]) {
    const rawValue = rawBiomarkers[biomarker];
    const correctedValue = correctedBiomarkers[biomarker];
    
    if (rawValue && correctedValue) {
      appliedCorrections.push({
        biomarker,
        rawValue,
        correctedValue,
        adjustmentFactor: correctedValue / rawValue,
        appliedFactors: getAppliedFactors(biomarker, context),
      });
    }
  }

  return {
    appliedCorrections,
    contextSnapshot: {
      fitzpatrickType: context.fitzpatrickType,
      bmi: context.bmi,
      ethnicity: context.ethnicity,
      lightingQualityIndex: context.lightingQualityIndex,
      motionIndex: context.motionIndex,
    },
    timestamp: new Date().toISOString(),
  };
}

function getAppliedFactors(biomarker: BiomarkerType, context: PCLContext): string[] {
  const factors: string[] = [];

  switch (biomarker) {
    case "HR":
      factors.push("Lighting Quality");
      if (context.hrvInstant !== undefined) factors.push("HRV Variance");
      if (context.temperature !== undefined) factors.push("Temperature");
      factors.push("Motion Index");
      break;
    
    case "HbA1c":
      factors.push("Fitzpatrick Type", "Lighting Quality", "BMI", "Ethnicity");
      if (context.vascularPulsatilityQuality !== undefined) {
        factors.push("Vascular Pulsatility");
      }
      break;
    
    case "Bilirubin":
      factors.push("Fitzpatrick Type", "Lighting Quality", "Color Temperature");
      if (context.hydration !== undefined) factors.push("Hydration");
      break;
  }

  return factors;
}
