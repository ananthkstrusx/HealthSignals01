/**
 * Risk Activation Engine - Governor 2: Force Risk Engine Activation on Baseline Resolve
 * VitalFusion Lab Baseline and Risk Unification Patch v1.1.0
 * 
 * Implements the rule:
 * IF lab_baseline_resolved == true THEN:
 *   - compute_risk_level
 *   - enable_risk_display
 * 
 * Two modes of risk computation:
 * 1. Value-based: When baseline is resolved, use clinical thresholds
 * 2. Signal-based: Fallback to rPPG signal stratification (Tier 3)
 */

import { 
  LabAnchoredParameter, 
  LabBaselineState,
  LabRiskLevel,
  RPPGSignals 
} from './types';
import { stratifyParameterRisk } from '../riskStratificationEngine';
import { secureLog } from '@/utils/secureLogger';

/**
 * Result of risk engine activation
 */
export interface RiskActivationResult {
  riskEnabled: boolean;
  riskLevel: LabRiskLevel;
  confidence: number;
  signalIndicators: string[];
  source: 'VALUE_BASED' | 'SIGNAL_DERIVED' | 'NONE';
}

/**
 * Clinical risk thresholds for each parameter
 */
const CLINICAL_RISK_BANDS: Record<LabAnchoredParameter, (v: number) => { riskLevel: LabRiskLevel; indicators: string[] }> = {
  HB: (v) => {
    if (v < 12) return { riskLevel: 'low', indicators: ['Below normal range', 'Possible anemia'] };
    if (v > 17) return { riskLevel: 'high', indicators: ['Above normal range', 'Polycythemia risk'] };
    if (v < 13 || v > 16) return { riskLevel: 'moderate', indicators: ['Borderline hemoglobin'] };
    return { riskLevel: 'normal', indicators: ['Within normal range'] };
  },
  GLUCOSE: (v) => {
    if (v < 70) return { riskLevel: 'low', indicators: ['Hypoglycemia risk'] };
    if (v > 125) return { riskLevel: 'high', indicators: ['Hyperglycemia risk', 'Diabetic range'] };
    if (v > 100) return { riskLevel: 'moderate', indicators: ['Pre-diabetic range'] };
    return { riskLevel: 'normal', indicators: ['Normal fasting glucose'] };
  },
  HBA1C: (v) => {
    if (v < 5.7) return { riskLevel: 'normal', indicators: ['Normal HbA1c'] };
    if (v < 6.5) return { riskLevel: 'moderate', indicators: ['Pre-diabetic range'] };
    if (v < 7.0) return { riskLevel: 'high', indicators: ['Diabetic range', 'Fair control'] };
    return { riskLevel: 'elevated', indicators: ['Diabetic range', 'Poor control'] };
  },
  CHOLESTEROL: (v) => {
    if (v < 200) return { riskLevel: 'normal', indicators: ['Desirable cholesterol'] };
    if (v < 240) return { riskLevel: 'moderate', indicators: ['Borderline high'] };
    return { riskLevel: 'high', indicators: ['High cholesterol', 'Cardiovascular risk'] };
  },
  NA: (v) => {
    if (v < 135) return { riskLevel: 'low', indicators: ['Hyponatremia'] };
    if (v > 145) return { riskLevel: 'high', indicators: ['Hypernatremia'] };
    if (v < 136 || v > 144) return { riskLevel: 'moderate', indicators: ['Borderline sodium'] };
    return { riskLevel: 'normal', indicators: ['Normal sodium'] };
  },
  K: (v) => {
    if (v < 3.5) return { riskLevel: 'low', indicators: ['Hypokalemia', 'Cardiac risk'] };
    if (v > 5.0) return { riskLevel: 'high', indicators: ['Hyperkalemia', 'Cardiac risk'] };
    if (v < 3.7 || v > 4.8) return { riskLevel: 'moderate', indicators: ['Borderline potassium'] };
    return { riskLevel: 'normal', indicators: ['Normal potassium'] };
  },
  CL: (v) => {
    if (v < 98) return { riskLevel: 'low', indicators: ['Low chloride', 'Metabolic alkalosis'] };
    if (v > 106) return { riskLevel: 'high', indicators: ['High chloride', 'Metabolic acidosis'] };
    return { riskLevel: 'normal', indicators: ['Normal chloride'] };
  },
  CA: (v) => {
    if (v < 8.5) return { riskLevel: 'low', indicators: ['Hypocalcemia'] };
    if (v > 10.5) return { riskLevel: 'high', indicators: ['Hypercalcemia'] };
    if (v < 8.8 || v > 10.2) return { riskLevel: 'moderate', indicators: ['Borderline calcium'] };
    return { riskLevel: 'normal', indicators: ['Normal calcium'] };
  },
  MG: (v) => {
    if (v < 1.7) return { riskLevel: 'low', indicators: ['Hypomagnesemia'] };
    if (v > 2.2) return { riskLevel: 'high', indicators: ['Hypermagnesemia'] };
    return { riskLevel: 'normal', indicators: ['Normal magnesium'] };
  },
  CREATININE: (v) => {
    if (v <= 1.2) return { riskLevel: 'normal', indicators: ['Normal kidney function'] };
    if (v <= 1.5) return { riskLevel: 'moderate', indicators: ['Mildly elevated'] };
    if (v <= 2.0) return { riskLevel: 'high', indicators: ['Elevated creatinine', 'Kidney concern'] };
    return { riskLevel: 'elevated', indicators: ['Significantly elevated', 'Kidney impairment'] };
  },
  BUN: (v) => {
    if (v <= 20) return { riskLevel: 'normal', indicators: ['Normal BUN'] };
    if (v <= 30) return { riskLevel: 'moderate', indicators: ['Mildly elevated BUN'] };
    if (v <= 50) return { riskLevel: 'high', indicators: ['Elevated BUN', 'Kidney concern'] };
    return { riskLevel: 'elevated', indicators: ['Significantly elevated BUN'] };
  },
  EGFR: (v) => {
    if (v >= 90) return { riskLevel: 'normal', indicators: ['Normal kidney function'] };
    if (v >= 60) return { riskLevel: 'moderate', indicators: ['Mild reduction in kidney function'] };
    if (v >= 30) return { riskLevel: 'high', indicators: ['Moderate reduction', 'Stage 3 CKD'] };
    if (v >= 15) return { riskLevel: 'elevated', indicators: ['Severe reduction', 'Stage 4 CKD'] };
    return { riskLevel: 'elevated', indicators: ['Kidney failure', 'Stage 5 CKD'] };
  },
};

/**
 * Parameter mapping for signal-based stratification
 */
const SIGNAL_PARAM_MAP: Record<LabAnchoredParameter, string> = {
  HB: 'hemoglobin',
  GLUCOSE: 'glucose',
  HBA1C: 'hba1c',
  CHOLESTEROL: 'cholesterol',
  NA: 'sodium',
  K: 'potassium',
  CL: 'sodium', // Derived from sodium
  CA: 'sodium', // Approximate from electrolyte balance
  MG: 'sodium', // Approximate from electrolyte balance
  CREATININE: 'creatinine',
  BUN: 'creatinine', // Related to kidney function
  EGFR: 'creatinine', // Derived from creatinine
};

/**
 * Activate risk engine for a parameter
 * Governor 2: Force Risk Engine Activation on Baseline Resolve
 */
export function activateRiskEngine(
  parameter: LabAnchoredParameter,
  baselineState: LabBaselineState,
  signals?: RPPGSignals
): RiskActivationResult {
  // If baseline is resolved, compute value-based risk
  if (baselineState.resolved && baselineState.value !== null) {
    const riskFn = CLINICAL_RISK_BANDS[parameter];
    const { riskLevel, indicators } = riskFn(baselineState.value);
    
    secureLog.log(`📊 [Governor 2] Risk engine ACTIVATED for ${parameter}:`, {
      value: baselineState.value,
      riskLevel,
      source: 'VALUE_BASED'
    });
    
    return {
      riskEnabled: true,
      riskLevel,
      confidence: 0.90, // High confidence when value-based
      signalIndicators: indicators,
      source: 'VALUE_BASED',
    };
  }
  
  // Fallback to signal-based risk stratification (Tier 3)
  if (signals && signals.sqiGlobal >= 0.5) {
    try {
      const signalParam = SIGNAL_PARAM_MAP[parameter];
      const result = stratifyParameterRisk(signalParam, signals);
      
      // Map the risk band to our risk level
      let riskLevel: LabRiskLevel = 'moderate';
      if (result.riskBand === 'low') riskLevel = 'low';
      else if (result.riskBand === 'moderate') riskLevel = 'moderate';
      else if (result.riskBand === 'high') riskLevel = 'high';
      
      secureLog.log(`📊 [Governor 2] Risk engine ACTIVATED for ${parameter} (signal-based):`, {
        riskBand: result.riskBand,
        confidence: result.confidence,
        source: 'SIGNAL_DERIVED'
      });
      
      return {
        riskEnabled: true,
        riskLevel,
        confidence: result.confidence,
        signalIndicators: result.signalIndicators,
        source: 'SIGNAL_DERIVED',
      };
    } catch (error) {
      secureLog.warn(`⚠️ [Governor 2] Signal-based risk failed for ${parameter}:`, error);
    }
  }
  
  // Cannot activate risk without signals or baseline
  secureLog.log(`⚠️ [Governor 2] Risk engine NOT ACTIVATED for ${parameter}: No baseline or signals`);
  return {
    riskEnabled: false,
    riskLevel: null,
    confidence: 0,
    signalIndicators: [],
    source: 'NONE',
  };
}

/**
 * Get risk level color for UI
 */
export function getRiskLevelColor(riskLevel: LabRiskLevel): 'green' | 'amber' | 'red' | 'gray' {
  switch (riskLevel) {
    case 'normal':
      return 'green';
    case 'low':
    case 'moderate':
      return 'amber';
    case 'high':
    case 'elevated':
      return 'red';
    default:
      return 'gray';
  }
}

/**
 * Get risk level label for display
 */
export function getRiskLevelLabel(riskLevel: LabRiskLevel): string {
  switch (riskLevel) {
    case 'normal':
      return 'Normal';
    case 'low':
      return 'Low';
    case 'moderate':
      return 'Moderate Risk';
    case 'high':
      return 'High Risk';
    case 'elevated':
      return 'Elevated';
    default:
      return 'Unknown';
  }
}
