/**
 * Layer 3: Confidence Scoring & Flagging
 * Assign confidence levels and flag abnormal corrected values
 */

import { BiomarkerValues, BiomarkerFlags, ClinicalThresholds, ConfidenceMetrics } from './types';

/**
 * Clinical thresholds for biomarker flagging
 * Based on standard clinical reference ranges
 */
export const CLINICAL_THRESHOLDS: ClinicalThresholds = {
  HbA1c: {
    low: 4.0,
    high: 5.7,
    unit: '%'
  },
  Glucose: {
    low: 70,
    high: 140, // Adjusted for post-prandial (will be dynamic)
    unit: 'mg/dL'
  },
  Cholesterol: {
    low: 100,
    high: 200,
    unit: 'mg/dL'
  },
  Hemoglobin: {
    low: 12.0,
    high: 17.5,
    unit: 'g/dL'
  },
  Bilirubin: {
    low: 0.1,
    high: 1.2,
    unit: 'mg/dL'
  },
  Creatinine: {
    low: 0.6,
    high: 1.2,
    unit: 'mg/dL'
  },
  Urea: {
    low: 7,
    high: 20,
    unit: 'mg/dL'
  },
  Potassium: {
    low: 3.5,
    high: 5.0,
    unit: 'mEq/L'
  },
  Sodium: {
    low: 135,
    high: 145,
    unit: 'mEq/L'
  },
  Magnesium: {
    low: 1.7,
    high: 2.2,
    unit: 'mg/dL'
  },
  Calcium: {
    low: 8.5,
    high: 10.2,
    unit: 'mg/dL'
  },
  CRP: {
    low: 0.0,
    high: 3.0,
    unit: 'mg/L'
  }
};

/**
 * Determine if current time is fasting or post-prandial
 * Fasting: 6 AM - 10 AM, Post-prandial: 10 AM - 11 PM, Night: 11 PM - 6 AM
 */
function getGlucoseTimeContext(): 'fasting' | 'postprandial' | 'night' {
  const hour = new Date().getHours();
  
  if (hour >= 6 && hour < 10) {
    return 'fasting';
  } else if (hour >= 22 || hour < 6) {
    return 'night';
  }
  return 'postprandial';
}

/**
 * Get dynamic glucose thresholds based on time of day
 */
function getGlucoseThresholds(): { low: number; high: number } {
  const timeContext = getGlucoseTimeContext();
  
  switch (timeContext) {
    case 'fasting':
      return { low: 70, high: 99 }; // Fasting glucose thresholds
    case 'postprandial':
      return { low: 70, high: 140 }; // Post-prandial thresholds (2h after meal)
    case 'night':
      return { low: 70, high: 120 }; // Night-time thresholds
  }
}

/**
 * Flag corrected biomarker values based on clinical thresholds
 * 
 * Example:
 * - Input: {"HbA1c": 5.6, "Cholesterol": 222.8, "Glucose": 88.0}
 * - Thresholds: {"HbA1c": (4.0, 5.7), "Cholesterol": (100, 200), "Glucose": (70, 99)}
 * - Output: {"HbA1c": "YELLOW", "Cholesterol": "RED FLAG", "Glucose": "GREEN"}
 */
export function flagBiomarkers(
  correctedValues: BiomarkerValues,
  thresholds?: ClinicalThresholds
): BiomarkerFlags {
  const clinicalThresholds = thresholds || CLINICAL_THRESHOLDS;
  const flags: BiomarkerFlags = {};
  
  for (const biomarker in correctedValues) {
    const value = correctedValues[biomarker];
    let threshold = clinicalThresholds[biomarker];
    
    if (value === undefined || !threshold) {
      continue;
    }
    
    // Apply dynamic thresholds for glucose based on time of day
    if (biomarker === 'Glucose') {
      const dynamicThresholds = getGlucoseThresholds();
      threshold = { ...threshold, ...dynamicThresholds };
    }
    
    const { low, high } = threshold;
    
    if (value >= low && value <= high) {
      flags[biomarker] = 'GREEN';
    } else if (value < low * 0.8 || value > high * 1.2) {
      flags[biomarker] = 'RED FLAG';
    } else {
      flags[biomarker] = 'YELLOW';
    }
  }
  
  return flags;
}

/**
 * Compute confidence score based on multiple factors
 */
export function computeConfidenceScore(
  biomarker: string,
  rppgValue: number,
  correctedValue: number,
  delta: number,
  vascularPulseQuality: number = 0.7,
  lightingQualityIndex: number = 0.8
): number {
  let confidence = 1.0;
  
  // Factor 1: Signal quality (VPQ)
  if (vascularPulseQuality < 0.5) {
    confidence *= 0.6;
  } else if (vascularPulseQuality < 0.7) {
    confidence *= 0.8;
  }
  
  // Factor 2: Lighting quality (LQI)
  if (lightingQualityIndex < 0.5) {
    confidence *= 0.7;
  } else if (lightingQualityIndex < 0.7) {
    confidence *= 0.9;
  }
  
  // Factor 3: Correction magnitude
  const percentChange = Math.abs(delta / rppgValue);
  if (percentChange > 0.5) {
    confidence *= 0.6; // Large correction reduces confidence
  } else if (percentChange > 0.3) {
    confidence *= 0.8;
  }
  
  // Factor 4: Physiological plausibility
  const threshold = CLINICAL_THRESHOLDS[biomarker];
  if (threshold) {
    const extremelyHigh = threshold.high * 2;
    const extremelyLow = threshold.low * 0.5;
    
    if (correctedValue > extremelyHigh || correctedValue < extremelyLow) {
      confidence *= 0.5; // Physiologically unlikely
    }
  }
  
  return Math.max(0.1, Math.min(1.0, confidence));
}

/**
 * Assign confidence level and generate recommendations
 */
export function assessConfidenceLevel(
  confidenceScore: number,
  flag: 'GREEN' | 'YELLOW' | 'RED FLAG'
): ConfidenceMetrics[string] {
  const factors: string[] = [];
  let level: 'low' | 'medium' | 'high' = 'high';
  
  if (confidenceScore >= 0.8) {
    level = 'high';
    factors.push('High signal quality');
    factors.push('Good lighting conditions');
  } else if (confidenceScore >= 0.5) {
    level = 'medium';
    factors.push('Acceptable signal quality');
    if (confidenceScore < 0.7) {
      factors.push('Consider retaking measurement');
    }
  } else {
    level = 'low';
    factors.push('Poor signal quality');
    factors.push('Improve lighting conditions');
    factors.push('Retake measurement recommended');
  }
  
  if (flag === 'RED FLAG') {
    factors.push('Value outside normal range - consult healthcare provider');
  } else if (flag === 'YELLOW') {
    factors.push('Value near threshold - monitor closely');
  }
  
  return {
    score: confidenceScore,
    level,
    factors
  };
}

/**
 * Batch confidence assessment for all biomarkers
 */
export function assessAllConfidence(
  rppgValues: BiomarkerValues,
  correctedValues: BiomarkerValues,
  deltas: { [key: string]: number },
  vpq: number = 0.7,
  lqi: number = 0.8
): ConfidenceMetrics {
  const flags = flagBiomarkers(correctedValues);
  const metrics: ConfidenceMetrics = {};
  
  for (const biomarker in correctedValues) {
    const rppg = rppgValues[biomarker];
    const corrected = correctedValues[biomarker];
    const delta = deltas[biomarker];
    const flag = flags[biomarker];
    
    if (rppg !== undefined && corrected !== undefined && delta !== undefined) {
      const score = computeConfidenceScore(
        biomarker,
        rppg,
        corrected,
        delta,
        vpq,
        lqi
      );
      
      metrics[biomarker] = assessConfidenceLevel(score, flag);
    }
  }
  
  return metrics;
}
