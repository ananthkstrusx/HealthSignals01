/**
 * Display Governor - Governor 3 & 4: Numeric Display + Confidence Decoupling + UI Unification
 * VitalFusion Lab Baseline and Risk Unification Patch v1.1.0
 * 
 * Governor 3 implements:
 * IF lab_baseline_resolved == true THEN:
 *   - allow_numeric_display
 *   - confidence_affects_badge_only
 * 
 * Governor 4 implements:
 * - all_lab_anchored_parameters_use: unified_lab_value_and_risk_card
 */

import { 
  LabAnchoredParameter, 
  LabBaselineState,
  OutputTier,
  LabUICardType,
  BadgeVariant
} from './types';
import { RiskActivationResult } from './riskActivation';
import { secureLog } from '@/utils/secureLogger';

/**
 * Display governance result
 */
export interface DisplayGovernanceResult {
  numericDisplayAllowed: boolean;
  confidenceAffectsBadgeOnly: boolean;
  displayTier: OutputTier;
  uiCardType: LabUICardType;
  badgeVariant: BadgeVariant;
  advisory?: string;
  warning?: string;
}

/**
 * Govern display for a parameter
 * Governor 3: Numeric display + confidence decoupling
 * Governor 4: Unified UI rendering
 */
export function governDisplay(
  parameter: LabAnchoredParameter,
  baselineState: LabBaselineState,
  riskResult: RiskActivationResult,
  tier: OutputTier
): DisplayGovernanceResult {
  // Governor 3: Numeric display allowed ONLY when baseline resolved
  const numericDisplayAllowed = baselineState.resolved && baselineState.value !== null;
  
  // Governor 3: Confidence affects badge only (not numeric display)
  // This means: if baseline is resolved, we ALWAYS show the value
  // Confidence only changes the badge styling (high/moderate/low confidence indicator)
  const confidenceAffectsBadgeOnly = numericDisplayAllowed;
  
  // Governor 4: Unified UI card type based on tier
  // Tier 1, 1.5, 2: unified_lab_value_and_risk_card (shows value + risk)
  // Tier 3: stratified_risk_card (shows risk band only)
  const uiCardType: LabUICardType = numericDisplayAllowed 
    ? 'unified_lab_value_and_risk_card' 
    : 'stratified_risk_card';
  
  // Badge variant based on risk level
  let badgeVariant: BadgeVariant = 'info';
  if (riskResult.riskLevel === 'normal') {
    badgeVariant = 'success';
  } else if (riskResult.riskLevel === 'moderate' || riskResult.riskLevel === 'low') {
    badgeVariant = 'warning';
  } else if (riskResult.riskLevel === 'high' || riskResult.riskLevel === 'elevated') {
    badgeVariant = 'error';
  }
  
  // Tier-based advisories
  const advisory = tier === 1.5 ? 'Recalibrate for best accuracy' : undefined;
  const warning = tier === 2 ? 'Recalibration recommended' : undefined;
  
  secureLog.log(`🎨 [Governor 3/4] Display governance for ${parameter}:`, {
    numericDisplayAllowed,
    confidenceAffectsBadgeOnly,
    uiCardType,
    tier,
    badgeVariant
  });
  
  return {
    numericDisplayAllowed,
    confidenceAffectsBadgeOnly,
    displayTier: tier,
    uiCardType,
    badgeVariant,
    advisory,
    warning,
  };
}

/**
 * Get the appropriate display format for a value
 */
export function formatLabValue(
  parameter: LabAnchoredParameter,
  value: number | null,
  numericDisplayAllowed: boolean
): string {
  if (!numericDisplayAllowed || value === null) {
    return '—';
  }
  
  // Format based on parameter type
  switch (parameter) {
    case 'HB':
      return `${value.toFixed(1)} g/dL`;
    case 'GLUCOSE':
      return `${Math.round(value)} mg/dL`;
    case 'HBA1C':
      return `${value.toFixed(1)}%`;
    case 'CHOLESTEROL':
      return `${Math.round(value)} mg/dL`;
    case 'NA':
      return `${Math.round(value)} mEq/L`;
    case 'K':
      return `${value.toFixed(1)} mEq/L`;
    case 'CL':
      return `${Math.round(value)} mEq/L`;
    case 'CA':
      return `${value.toFixed(1)} mg/dL`;
    case 'MG':
      return `${value.toFixed(1)} mEq/L`;
    case 'CREATININE':
      return `${value.toFixed(2)} mg/dL`;
    case 'BUN':
      return `${Math.round(value)} mg/dL`;
    case 'EGFR':
      return `${Math.round(value)} mL/min`;
    default:
      return `${value}`;
  }
}

/**
 * Get parameter display name
 */
export function getParameterDisplayName(parameter: LabAnchoredParameter): string {
  const names: Record<LabAnchoredParameter, string> = {
    HB: 'Hemoglobin',
    GLUCOSE: 'Blood Glucose',
    HBA1C: 'HbA1c',
    CHOLESTEROL: 'Total Cholesterol',
    NA: 'Sodium',
    K: 'Potassium',
    CL: 'Chloride',
    CA: 'Calcium',
    MG: 'Magnesium',
    CREATININE: 'Creatinine',
    BUN: 'Blood Urea Nitrogen',
    EGFR: 'eGFR',
  };
  return names[parameter];
}

/**
 * Get parameter unit
 */
export function getParameterUnit(parameter: LabAnchoredParameter): string {
  const units: Record<LabAnchoredParameter, string> = {
    HB: 'g/dL',
    GLUCOSE: 'mg/dL',
    HBA1C: '%',
    CHOLESTEROL: 'mg/dL',
    NA: 'mEq/L',
    K: 'mEq/L',
    CL: 'mEq/L',
    CA: 'mg/dL',
    MG: 'mEq/L',
    CREATININE: 'mg/dL',
    BUN: 'mg/dL',
    EGFR: 'mL/min/1.73m²',
  };
  return units[parameter];
}

/**
 * Get normal range for parameter
 */
export function getParameterNormalRange(parameter: LabAnchoredParameter): string {
  const ranges: Record<LabAnchoredParameter, string> = {
    HB: '12.0-17.0 g/dL',
    GLUCOSE: '70-100 mg/dL',
    HBA1C: '< 5.7%',
    CHOLESTEROL: '< 200 mg/dL',
    NA: '135-145 mEq/L',
    K: '3.5-5.0 mEq/L',
    CL: '98-106 mEq/L',
    CA: '8.5-10.5 mg/dL',
    MG: '1.7-2.2 mEq/L',
    CREATININE: '0.7-1.2 mg/dL',
    BUN: '7-20 mg/dL',
    EGFR: '> 90 mL/min',
  };
  return ranges[parameter];
}
