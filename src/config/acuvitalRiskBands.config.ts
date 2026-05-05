/**
 * AcuVital One - Emergency Hotfix Configuration
 * 
 * AUTHORITATIVE RISK BAND TABLES
 * 
 * NO POINT ESTIMATES ALLOWED - All outputs are:
 * - Risk Band (Low / Moderate / Elevated / High / Indeterminate)
 * - Value Range (bounded interval, not a point)
 * - Confidence State (High / Medium / Low)
 * 
 * @severity CRITICAL
 * @override MUST OVERRIDE ALL EXISTING RENDERING LOGIC
 */

// ============================================================================
// TYPES - Risk Band System
// ============================================================================

export type RiskBandLevel = 'Low' | 'Moderate' | 'Elevated' | 'High' | 'Indeterminate';

export type ConfidenceState = 'High' | 'Medium' | 'Low' | 'Insufficient';

export type ValueRangeDisplay = string; // e.g., "60-80" or "Insufficient stability"

export interface RiskBandOutput {
  /** Risk band classification */
  riskBand: RiskBandLevel;
  /** Value range as bounded interval (never a point) */
  valueRange: ValueRangeDisplay;
  /** Confidence state */
  confidence: ConfidenceState;
  /** Optional explanatory tooltip */
  tooltip?: string;
  /** Whether temporal stability gate passed */
  temporalStabilityPassed: boolean;
  /** Whether clinical anchor was applied */
  clinicalAnchorApplied: boolean;
  /** Calibration warning if anchor divergence detected */
  calibrationWarning?: string;
}

export interface ValueRange {
  min: number;
  max: number;
}

export interface RiskBandDefinition {
  level: RiskBandLevel;
  range: ValueRange;
  label: string;
}

// ============================================================================
// HEART RATE RISK BANDS (bpm)
// ============================================================================

export const HEART_RATE_RISK_BANDS: RiskBandDefinition[] = [
  { level: 'Low', range: { min: 60, max: 80 }, label: 'Normal resting range' },
  { level: 'Moderate', range: { min: 50, max: 59 }, label: 'Lower moderate' },
  { level: 'Moderate', range: { min: 81, max: 90 }, label: 'Upper moderate' },
  { level: 'Elevated', range: { min: 40, max: 49 }, label: 'Low elevated' },
  { level: 'Elevated', range: { min: 91, max: 110 }, label: 'High elevated' },
  { level: 'High', range: { min: 0, max: 39 }, label: 'Critical low' },
  { level: 'High', range: { min: 111, max: 300 }, label: 'Critical high' },
];

/** HR <50 without anchor or low confidence → Indeterminate */
export const HEART_RATE_INDETERMINATE_THRESHOLD = 50;

// ============================================================================
// BLOOD PRESSURE RISK BANDS (mmHg) - Systolic / Diastolic
// ============================================================================

export const SYSTOLIC_BP_RISK_BANDS: RiskBandDefinition[] = [
  { level: 'Low', range: { min: 100, max: 120 }, label: 'Normal systolic' },
  { level: 'Moderate', range: { min: 90, max: 99 }, label: 'Lower moderate systolic' },
  { level: 'Moderate', range: { min: 121, max: 130 }, label: 'Upper moderate systolic' },
  { level: 'Elevated', range: { min: 80, max: 89 }, label: 'Low elevated systolic' },
  { level: 'Elevated', range: { min: 131, max: 150 }, label: 'High elevated systolic' },
  { level: 'High', range: { min: 0, max: 79 }, label: 'Critical low systolic' },
  { level: 'High', range: { min: 151, max: 300 }, label: 'Critical high systolic' },
];

export const DIASTOLIC_BP_RISK_BANDS: RiskBandDefinition[] = [
  { level: 'Low', range: { min: 65, max: 80 }, label: 'Normal diastolic' },
  { level: 'Moderate', range: { min: 60, max: 64 }, label: 'Lower moderate diastolic' },
  { level: 'Moderate', range: { min: 81, max: 85 }, label: 'Upper moderate diastolic' },
  { level: 'Elevated', range: { min: 50, max: 59 }, label: 'Low elevated diastolic' },
  { level: 'Elevated', range: { min: 86, max: 95 }, label: 'High elevated diastolic' },
  { level: 'High', range: { min: 0, max: 49 }, label: 'Critical low diastolic' },
  { level: 'High', range: { min: 96, max: 200 }, label: 'Critical high diastolic' },
];

// ============================================================================
// HEMOGLOBIN RISK BANDS (g/dL)
// ============================================================================

export const HEMOGLOBIN_RISK_BANDS: RiskBandDefinition[] = [
  { level: 'Low', range: { min: 13.5, max: 15.5 }, label: 'Normal hemoglobin' },
  { level: 'Moderate', range: { min: 11, max: 13.4 }, label: 'Lower moderate' },
  { level: 'Moderate', range: { min: 15.6, max: 17 }, label: 'Upper moderate' },
  { level: 'Elevated', range: { min: 9, max: 10.9 }, label: 'Low elevated' },
  { level: 'Elevated', range: { min: 17.1, max: 18 }, label: 'High elevated' },
  { level: 'High', range: { min: 0, max: 8.9 }, label: 'Critical low' },
  { level: 'High', range: { min: 18.1, max: 25 }, label: 'Critical high' },
];

/** Hb <10 without anchor → Indeterminate */
export const HEMOGLOBIN_INDETERMINATE_THRESHOLD = 10;

// ============================================================================
// HbA1c RISK BANDS (%)
// ============================================================================

export const HBA1C_RISK_BANDS: RiskBandDefinition[] = [
  { level: 'Low', range: { min: 4.8, max: 5.6 }, label: 'Normal HbA1c' },
  { level: 'Moderate', range: { min: 5.7, max: 6.4 }, label: 'Pre-diabetic range' },
  { level: 'Elevated', range: { min: 6.5, max: 7.5 }, label: 'Diabetic range' },
  { level: 'High', range: { min: 7.6, max: 15 }, label: 'Poorly controlled' },
];

/** HbA1c requires longitudinal history - if insufficient → Indeterminate */
export const HBA1C_MIN_HISTORY_READINGS = 3;

// ============================================================================
// NEURO RISK BANDS (Video-based Composite)
// ============================================================================

export const NEURO_RISK_INTERPRETATIONS: Record<RiskBandLevel, string> = {
  'Low': 'Stable neuro-motor patterns',
  'Moderate': 'Minor deviations',
  'Elevated': 'Recurrent instability',
  'High': 'Sustained abnormal cues',
  'Indeterminate': 'Insufficient data for assessment',
};

// ============================================================================
// RESPIRATORY RISK BANDS
// ============================================================================

export const RESPIRATORY_RISK_INTERPRETATIONS: Record<RiskBandLevel, string> = {
  'Low': 'Regular breathing patterns',
  'Moderate': 'Mild irregularity',
  'Elevated': 'Recurrent strain',
  'High': 'Sustained abnormal breathing cues',
  'Indeterminate': 'Insufficient data for assessment',
};

// ============================================================================
// SpO2 RISK BANDS (%)
// ============================================================================

export const SPO2_RISK_BANDS: RiskBandDefinition[] = [
  { level: 'Low', range: { min: 95, max: 100 }, label: 'Normal oxygen saturation' },
  { level: 'Moderate', range: { min: 92, max: 94 }, label: 'Mild hypoxemia' },
  { level: 'Elevated', range: { min: 88, max: 91 }, label: 'Moderate hypoxemia' },
  { level: 'High', range: { min: 0, max: 87 }, label: 'Severe hypoxemia' },
];

// ============================================================================
// GLUCOSE RISK BANDS (mg/dL)
// ============================================================================

export const GLUCOSE_RISK_BANDS: RiskBandDefinition[] = [
  { level: 'Low', range: { min: 70, max: 100 }, label: 'Normal fasting glucose' },
  { level: 'Moderate', range: { min: 100, max: 125 }, label: 'Pre-diabetic range' },
  { level: 'Elevated', range: { min: 126, max: 180 }, label: 'Diabetic range' },
  { level: 'High', range: { min: 181, max: 500 }, label: 'High glucose' },
  { level: 'High', range: { min: 0, max: 69 }, label: 'Hypoglycemia' },
];

// ============================================================================
// CHOLESTEROL RISK BANDS (mg/dL)
// ============================================================================

export const CHOLESTEROL_RISK_BANDS: RiskBandDefinition[] = [
  { level: 'Low', range: { min: 0, max: 200 }, label: 'Desirable' },
  { level: 'Moderate', range: { min: 201, max: 239 }, label: 'Borderline high' },
  { level: 'Elevated', range: { min: 240, max: 280 }, label: 'High' },
  { level: 'High', range: { min: 281, max: 500 }, label: 'Very high' },
];

// ============================================================================
// TEMPORAL STABILITY CONFIGURATION
// ============================================================================

/** Minimum number of valid windows required before assigning any risk band */
export const TEMPORAL_STABILITY_MIN_WINDOWS = 2; // Reduced from 3 to prevent excessive "Indeterminate"

/** Convergence threshold for variance across windows */
export const TEMPORAL_CONVERGENCE_THRESHOLD = 0.20; // 20% variance max (relaxed from 15%)

// ============================================================================
// UI RENDERING RULES (HARD BLOCKS)
// ============================================================================

export const UI_ALLOWED_ELEMENTS = [
  'Risk Band',
  'Value Range',
  'Confidence indicator',
  'Neutral explanatory tooltip',
] as const;

export const UI_FORBIDDEN_ELEMENTS = [
  'Single-point numbers',
  '"Exact" vitals',
  'Medical claims',
  'Alarmist language',
] as const;

/** If Confidence < Medium, force these values */
export const LOW_CONFIDENCE_OVERRIDES = {
  riskBand: 'Indeterminate' as RiskBandLevel,
  valueRange: 'Unavailable' as ValueRangeDisplay,
};

// ============================================================================
// RISK BAND COLOR MAPPING (United Airlines Theme)
// ============================================================================

// United Airlines Theme Colors:
// Navy: hsl(210, 100%, 13%) - primary brand
// Gold: hsl(45, 50%, 52%) - accent
// Blue: hsl(199, 89%, 48%) - info/highlight

export const RISK_BAND_COLORS: Record<RiskBandLevel, { bg: string; text: string; border: string }> = {
  'Low': { 
    bg: 'bg-[hsl(210,100%,13%)]/10 dark:bg-[hsl(210,100%,13%)]/20', 
    text: 'text-[hsl(210,100%,13%)] dark:text-[hsl(45,50%,52%)]', 
    border: 'border-[hsl(45,50%,52%)]/40 dark:border-[hsl(45,50%,52%)]/60' 
  },
  'Moderate': { 
    bg: 'bg-[hsl(45,50%,52%)]/15 dark:bg-[hsl(45,50%,52%)]/20', 
    text: 'text-[hsl(210,100%,13%)] dark:text-[hsl(45,70%,70%)]', 
    border: 'border-[hsl(45,50%,52%)] dark:border-[hsl(45,50%,52%)]' 
  },
  'Elevated': { 
    bg: 'bg-orange-100/80 dark:bg-orange-950/30', 
    text: 'text-orange-800 dark:text-orange-300', 
    border: 'border-orange-300 dark:border-orange-700' 
  },
  'High': { 
    bg: 'bg-red-100/80 dark:bg-red-950/30', 
    text: 'text-red-800 dark:text-red-300', 
    border: 'border-red-300 dark:border-red-700' 
  },
  'Indeterminate': { 
    bg: 'bg-[hsl(199,89%,48%)]/10 dark:bg-[hsl(210,100%,13%)]/30', 
    text: 'text-[hsl(210,100%,13%)] dark:text-[hsl(199,89%,70%)]', 
    border: 'border-[hsl(199,89%,48%)]/30 dark:border-[hsl(199,89%,48%)]/40' 
  },
};

export const CONFIDENCE_STATE_COLORS: Record<ConfidenceState, { bg: string; text: string }> = {
  'High': { bg: 'bg-[hsl(210,100%,13%)]/15', text: 'text-[hsl(210,100%,13%)]' },
  'Medium': { bg: 'bg-[hsl(45,50%,52%)]/20', text: 'text-[hsl(210,100%,13%)]' },
  'Low': { bg: 'bg-orange-100', text: 'text-orange-800' },
  'Insufficient': { bg: 'bg-gray-100', text: 'text-gray-600' },
};
