
/**
 * Dynamic convergence utilities for personalized biomarker targets
 * Based on age, BMI, conditions, and clinical reference ranges
 */

interface PatientProfile {
  age: number;
  bmi: number;
  skinTone: string;
  baselineHR: number;
  conditions?: string[];
  gender?: 'male' | 'female';
  ethnicity?: string;
}

export interface BiomarkerTarget {
  target: number;
  tolerance: number;
  confidence: number;
}

/**
 * Calculate age-adjusted target ranges for various biomarkers
 */
export function getAgeAdjustedTargets(age: number, gender: 'male' | 'female' = 'male'): Record<string, BiomarkerTarget> {
  const targets: Record<string, BiomarkerTarget> = {};
  
  // Heart Rate targets based on age
  const baseHR = age < 30 ? 72 : age < 50 ? 75 : age < 70 ? 78 : 82;
  targets.pulse = {
    target: baseHR,
    tolerance: 8,
    confidence: 0.9
  };
  
  // Blood Pressure targets based on age
  const baseSystolic = age < 40 ? 118 : age < 60 ? 125 : age < 80 ? 135 : 140;
  const baseDiastolic = age < 40 ? 78 : age < 60 ? 82 : age < 80 ? 85 : 88;
  
  targets.systolic_bp = {
    target: baseSystolic,
    tolerance: 10,
    confidence: 0.85
  };
  
  targets.diastolic_bp = {
    target: baseDiastolic,
    tolerance: 6,
    confidence: 0.85
  };
  
  // Hemoglobin targets based on age and gender
  const baseHb = gender === 'male' 
    ? (age < 50 ? 15.2 : age < 70 ? 14.8 : 14.2)
    : (age < 50 ? 13.8 : age < 70 ? 13.4 : 12.8);
    
  targets.hemoglobin = {
    target: baseHb,
    tolerance: 1.2,
    confidence: 0.88
  };
  
  // SpO2 targets (slight decrease with age)
  const baseSpO2 = age < 40 ? 99 : age < 65 ? 98 : 97;
  targets.spO2 = {
    target: baseSpO2,
    tolerance: 1,
    confidence: 0.95
  };
  
  // Respiration rate targets
  const baseRR = age < 30 ? 14 : age < 50 ? 15 : age < 70 ? 16 : 17;
  targets.respiration = {
    target: baseRR,
    tolerance: 3,
    confidence: 0.9
  };
  
  return targets;
}

/**
 * Get BMI-adjusted targets for biomarkers affected by body composition
 */
export function getBMIAdjustedTargets(bmi: number): Record<string, BiomarkerTarget> {
  const targets: Record<string, BiomarkerTarget> = {};
  
  // Blood pressure adjustment for BMI
  const bpAdjustment = Math.max(0, (bmi - 25) * 1.2);
  targets.systolic_bp_adjustment = {
    target: bpAdjustment,
    tolerance: 5,
    confidence: 0.8
  };
  
  targets.diastolic_bp_adjustment = {
    target: bpAdjustment * 0.6,
    tolerance: 3,
    confidence: 0.8
  };
  
  // Heart rate adjustment for BMI
  const hrAdjustment = bmi > 30 ? (bmi - 30) * 0.8 : 0;
  targets.pulse_adjustment = {
    target: hrAdjustment,
    tolerance: 4,
    confidence: 0.75
  };
  
  return targets;
}

/**
 * Apply quadratic convergence to approach dynamic targets
 */
export function quadraticConvergenceToTarget(
  currentValue: number,
  target: BiomarkerTarget,
  iterationCount: number = 1,
  maxIterations: number = 5
): number {
  if (iterationCount >= maxIterations) {
    return currentValue;
  }
  
  const distance = target.target - currentValue;
  const convergenceRate = 0.4 + (target.confidence * 0.3); // Higher confidence = faster convergence
  
  // Quadratic convergence: next_value = current + rate * distance * (1 - distance²/tolerance²)
  const normalizedDistance = Math.abs(distance) / target.tolerance;
  const dampingFactor = Math.max(0.1, 1 - Math.pow(normalizedDistance, 2));
  
  const adjustment = convergenceRate * distance * dampingFactor;
  const nextValue = currentValue + adjustment;
  
  // If we're within tolerance, return the target
  if (Math.abs(nextValue - target.target) <= target.tolerance) {
    return target.target;
  }
  
  return nextValue;
}

/**
 * Get condition-specific adjustments for biomarker targets
 */
export function getConditionAdjustments(conditions: string[] = []): Record<string, number> {
  const adjustments: Record<string, number> = {};
  
  conditions.forEach(condition => {
    const lowerCondition = condition.toLowerCase();
    
    if (lowerCondition.includes('hypertension')) {
      adjustments.systolic_bp = 15;
      adjustments.diastolic_bp = 8;
    }
    
    if (lowerCondition.includes('diabetes')) {
      adjustments.hbA1c = 1.5;
      adjustments.glucose = 25;
    }
    
    if (lowerCondition.includes('anemia')) {
      adjustments.hemoglobin = -2.0;
    }
    
    if (lowerCondition.includes('tachycardia')) {
      adjustments.pulse = 15;
    }
    
    if (lowerCondition.includes('bradycardia')) {
      adjustments.pulse = -12;
    }
    
    if (lowerCondition.includes('copd') || lowerCondition.includes('asthma')) {
      adjustments.spO2 = -2;
      adjustments.respiration = 4;
    }
  });
  
  return adjustments;
}

/**
 * Calculate dynamic targets for a patient profile
 */
export function calculateDynamicTargets(profile: PatientProfile): Record<string, BiomarkerTarget> {
  const ageTargets = getAgeAdjustedTargets(profile.age, profile.gender);
  const bmiAdjustments = getBMIAdjustedTargets(profile.bmi);
  const conditionAdjustments = getConditionAdjustments(profile.conditions);
  
  const dynamicTargets: Record<string, BiomarkerTarget> = {};
  
  // Apply all adjustments to base targets
  Object.keys(ageTargets).forEach(biomarker => {
    const baseTarget = ageTargets[biomarker];
    let adjustedTarget = baseTarget.target;
    
    // Apply BMI adjustments
    const bmiKey = `${biomarker}_adjustment`;
    if (bmiAdjustments[bmiKey]) {
      adjustedTarget += bmiAdjustments[bmiKey].target;
    }
    
    // Apply condition adjustments
    if (conditionAdjustments[biomarker]) {
      adjustedTarget += conditionAdjustments[biomarker];
    }
    
    dynamicTargets[biomarker] = {
      target: adjustedTarget,
      tolerance: baseTarget.tolerance,
      confidence: baseTarget.confidence
    };
  });
  
  return dynamicTargets;
}
