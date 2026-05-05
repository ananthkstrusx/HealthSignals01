/**
 * Unified Calibration Engine for AI Biomarkers
 * Applies device-specific corrections to raw predictions
 */

import { getCalibrationCoefficients, CLINICAL_THRESHOLDS, BiomarkerKey } from './calibrationConfig';
import { 
  applyAPCCorrections, 
  APCProfile,
  calculateLightingQualityIndex,
  calculateVascularPulseQuality
} from './adaptivePhysiophotometricCorrection';

export interface CalibrationInput {
  rawValue: number;
  biomarker: BiomarkerKey;
  deviceId?: string;
  metadata?: {
    skinTone?: string;
    lighting?: number;
    age?: number;
    gender?: string;
  };
  apcProfile?: APCProfile; // Adaptive Physiophotometric Correction profile
}

export interface CalibrationOutput {
  calibratedValue: number;
  rawValue: number;
  correction: number;
  method: 'offset' | 'linear_regression' | 'apc_enhanced';
  confidence: number;
  flags: string[];
  calibrationVersion: string;
  timestamp: string;
  apcCorrectionFactor?: number; // APC adjustment factor if applied
}

/**
 * Main calibration function
 * Applies biomarker-specific calibration (offset or linear regression)
 */
export function applyCalibratedCorrection(input: CalibrationInput): CalibrationOutput {
  const { rawValue, biomarker, deviceId, metadata, apcProfile } = input;
  const coefficients = getCalibrationCoefficients(biomarker, deviceId);
  
  let calibratedValue: number;
  let correction: number;
  
  // Step 1: Apply base calibration method
  if (coefficients.method === 'offset') {
    calibratedValue = rawValue + coefficients.alpha;
    correction = coefficients.alpha;
  } else {
    // Linear regression: y = α + β * x
    calibratedValue = coefficients.alpha + coefficients.beta * rawValue;
    correction = calibratedValue - rawValue;
  }
  
  // Step 2: Apply Adaptive Physiophotometric Correction (APC) for HbA1c and Cholesterol
  let apcCorrectionFactor: number | undefined;
  let finalMethod: 'offset' | 'linear_regression' | 'apc_enhanced' = coefficients.method;
  
  if (apcProfile && (biomarker === 'hba1c' || biomarker === 'totalCholesterol')) {
    const beforeAPC = calibratedValue;
    const apcInput = biomarker === 'hba1c' 
      ? { hba1c: calibratedValue }
      : { totalCholesterol: calibratedValue };
    
    const apcResult = applyAPCCorrections(apcInput, apcProfile);
    
    if (biomarker === 'hba1c' && apcResult.hba1c !== undefined) {
      calibratedValue = apcResult.hba1c;
      apcCorrectionFactor = apcResult.correctionFactors.hba1c;
      finalMethod = 'apc_enhanced';
    } else if (biomarker === 'totalCholesterol' && apcResult.totalCholesterol !== undefined) {
      calibratedValue = apcResult.totalCholesterol;
      apcCorrectionFactor = apcResult.correctionFactors.cholesterol;
      finalMethod = 'apc_enhanced';
    }
    
    // Update correction to reflect total change
    correction = calibratedValue - rawValue;
  }
  
  // Step 3: Generate confidence based on validation metrics
  const confidence = calculateConfidence(biomarker, calibratedValue, coefficients.validationMetrics);
  
  // Step 4: Auto-flag based on clinical thresholds
  const flags = generateFlags(biomarker, calibratedValue, rawValue);
  
  return {
    calibratedValue: Math.max(0, calibratedValue), // Ensure non-negative
    rawValue,
    correction,
    method: finalMethod,
    confidence,
    flags,
    calibrationVersion: coefficients.datasetVersion,
    timestamp: new Date().toISOString(),
    apcCorrectionFactor
  };
}

/**
 * Batch calibration for multiple biomarkers
 */
export function calibrateBiomarkers(inputs: Partial<Record<BiomarkerKey, number>> & {
  deviceId?: string;
  metadata?: any;
}): Record<string, CalibrationOutput> {
  const results: Record<string, CalibrationOutput> = {};
  const { deviceId, metadata, ...biomarkers } = inputs;
  
  // Calibrate all provided biomarkers
  Object.entries(biomarkers).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      results[key] = applyCalibratedCorrection({
        rawValue: value,
        biomarker: key as BiomarkerKey,
        deviceId,
        metadata
      });
    }
  });
  
  return results;
}

/**
 * Calculate confidence based on validation metrics and value range
 */
function calculateConfidence(
  biomarker: string,
  value: number,
  metrics?: { bias: number; rmse: number; r2: number }
): number {
  if (!metrics) return 0.75;
  
  // Base confidence from R²
  let confidence = metrics.r2;
  
  // Adjust based on RMSE relative to value
  const relativeError = metrics.rmse / Math.max(value, 1);
  confidence *= (1 - Math.min(relativeError, 0.3));
  
  // Clamp between 0.5 and 0.99
  return Math.max(0.5, Math.min(0.99, confidence));
}

/**
 * Generate clinical flags based on thresholds
 */
function generateFlags(biomarker: string, calibratedValue: number, rawValue: number): string[] {
  const flags: string[] = [];
  
  if (biomarker === 'hba1c') {
    const thresholds = CLINICAL_THRESHOLDS.hba1c;
    if (calibratedValue >= thresholds.poorControl) {
      flags.push('CRITICAL: Poor diabetes control - Lab confirmation required');
    } else if (calibratedValue >= thresholds.diabetes) {
      flags.push('WARNING: Diabetes range - Consult healthcare provider');
    } else if (calibratedValue >= thresholds.prediabetes) {
      flags.push('ALERT: Prediabetes range - Lifestyle modification recommended');
    }
  } else if (biomarker === 'bilirubin') {
    const thresholds = CLINICAL_THRESHOLDS.bilirubin;
    if (calibratedValue >= thresholds.severeJaundice) {
      flags.push('CRITICAL: Severe hyperbilirubinemia - Immediate medical attention');
    } else if (calibratedValue >= thresholds.moderateJaundice) {
      flags.push('WARNING: Moderate jaundice - Lab confirmation required');
    } else if (calibratedValue >= thresholds.mildJaundice) {
      flags.push('ALERT: Mild elevation - Monitor and retest');
    }
  } else if (biomarker === 'heartRate') {
    const thresholds = CLINICAL_THRESHOLDS.heartRate;
    if (calibratedValue < thresholds.bradycardiaLow) {
      flags.push('CRITICAL: Severe bradycardia - Seek immediate medical attention');
    } else if (calibratedValue < thresholds.bradycardiaModerate) {
      flags.push('WARNING: Bradycardia - Consult healthcare provider');
    } else if (calibratedValue > thresholds.tachycardiaHigh) {
      flags.push('CRITICAL: Severe tachycardia - Seek immediate medical attention');
    } else if (calibratedValue > thresholds.tachycardiaModerate) {
      flags.push('WARNING: Tachycardia - Monitor and consult if persistent');
    }
  }
  
  // Flag large corrections
  const correctionMagnitude = Math.abs(calibratedValue - rawValue);
  const relativeCorrectionHR = biomarker === 'heartRate' ? correctionMagnitude / Math.max(rawValue, 1) : 0;
  const relativeCorrectionOther = biomarker !== 'heartRate' ? correctionMagnitude / Math.max(rawValue, 0.1) : 0;
  
  if (relativeCorrectionHR > 0.3 || relativeCorrectionOther > 0.5) {
    flags.push('INFO: Large calibration correction applied - Consider lab verification');
  }
  
  return flags;
}

/**
 * Log calibration metadata for monitoring
 */
export function logCalibrationEvent(output: CalibrationOutput, biomarker: string) {
  console.log(`[Calibration] ${biomarker.toUpperCase()}`, {
    raw: output.rawValue,
    calibrated: output.calibratedValue,
    correction: output.correction,
    method: output.method,
    confidence: output.confidence,
    flags: output.flags,
    version: output.calibrationVersion,
    timestamp: output.timestamp
  });
}
