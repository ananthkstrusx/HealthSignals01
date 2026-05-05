/**
 * Lab Governance Types - Unified Type Definitions
 * VitalFusion Lab Baseline and Risk Unification Patch v1.1.0
 * 
 * Defines types for all 12 lab-anchored parameters across:
 * - Metabolic: HB, GLUCOSE, HBA1C, CHOLESTEROL
 * - Electrolytes: NA, K, CL, CA, MG
 * - Renal: CREATININE, BUN, EGFR
 */

/**
 * All lab-anchored parameters governed by this module
 */
export type LabAnchoredParameter =
  | 'HB' | 'GLUCOSE' | 'HBA1C' | 'CHOLESTEROL'  // Metabolic
  | 'NA' | 'K' | 'CL' | 'CA' | 'MG'             // Electrolytes
  | 'CREATININE' | 'BUN' | 'EGFR';              // Renal

/**
 * Calibration/verification state for a lab baseline
 */
export type CalibrationState = 'UNVERIFIED' | 'PENDING' | 'VERIFIED';

/**
 * Source of the lab baseline data
 */
export type LabBaselineSource = 
  | 'CLINICAL_LAB_BASELINE'  // NEW: EMR-centric single source of truth (Priority 0)
  | 'LAB_CALIBRATION'        // From lab calibration wizard
  | 'LABORATORY_RESULTS'     // From uploaded lab results
  | 'BLOOD_WORK'             // From blood work uploads
  | 'HEALTH_PRESCREENING'    // From health prescreening data
  | 'DIAGNOSTIC_MEASURED'    // From diagnostic measurements
  | null;

/**
 * Lab baseline state after resolution (Governor 1 output)
 */
export interface LabBaselineState {
  resolved: boolean;
  calibrationState: CalibrationState;
  value: number | null;
  labTimestamp: string | null;
  source: LabBaselineSource;
}

/**
 * Risk level categories for lab parameters
 */
export type LabRiskLevel = 'low' | 'moderate' | 'high' | 'normal' | 'elevated' | null;

/**
 * Output tier from SpectraSense
 */
export type OutputTier = 1 | 1.5 | 2 | 3;

/**
 * UI card type for rendering
 */
export type LabUICardType = 'unified_lab_value_and_risk_card' | 'stratified_risk_card';

/**
 * Badge variant for risk display
 */
export type BadgeVariant = 'success' | 'warning' | 'error' | 'info';

/**
 * Trend Analysis Result (from labTrendAnalyzer)
 */
export interface LabTrendResult {
  /** Direction of trend */
  direction: 'increasing' | 'stable' | 'decreasing';
  /** Velocity of change */
  velocity: 'rapid' | 'gradual' | 'minimal';
  /** Confidence in trend analysis (0-1) */
  confidence: number;
  /** Human-readable insight */
  insightText: string;
  /** 7-day forecast value */
  forecast7Day?: number;
  /** 30-day forecast value */
  forecast30Day?: number;
  /** Forecast confidence for 7-day */
  forecast7DayConfidence?: number;
  /** Forecast confidence for 30-day */
  forecast30DayConfidence?: number;
  /** Risk approaching threshold alert */
  riskApproaching?: boolean;
  /** Risk alert message */
  riskAlertMessage?: string;
  /** Days until threshold reached */
  daysToThreshold?: number;
  /** Historical data point count */
  dataPointCount?: number;
}

/**
 * Complete Lab Governance Result (output of applyLabGovernance)
 */
export interface LabGovernanceResult {
  /** Parameter being governed */
  parameter: LabAnchoredParameter;
  /** Baseline resolution state (Governor 1) */
  baselineState: LabBaselineState;
  /** Computed risk level (Governor 2) */
  riskLevel: LabRiskLevel;
  /** Whether risk display is enabled */
  riskEnabled: boolean;
  /** Whether numeric display is allowed (Governor 3) */
  numericDisplayAllowed: boolean;
  /** Confidence only affects badge, not value (Governor 3) */
  confidenceAffectsBadgeOnly: boolean;
  /** Output tier (1, 1.5, 2, 3) */
  displayTier: OutputTier;
  /** UI card type to use (Governor 4) */
  uiCardType: LabUICardType;
  /** Badge variant for styling */
  badgeVariant: BadgeVariant;
  /** Whether fail-safe was triggered (Governor 5) */
  failSafeTriggered: boolean;
  /** Fail-safe message if triggered */
  failSafeMessage: string | null;
  /** Fail-safe guidance for user action */
  failSafeGuidance: string | null;
  /** Advisory message for Tier 1.5 */
  advisory?: string;
  /** Warning message for Tier 2 */
  warning?: string;
  /** Signal-based risk indicators */
  signalIndicators: string[];
  /** Risk computation confidence */
  riskConfidence: number;
  /** NEW: Trend analysis result (Governor 6) */
  trend?: LabTrendResult;
}

/**
 * Clinical Lab Baseline entry (from clinical_lab_baseline table)
 */
export interface ClinicalLabBaselineEntry {
  parameter: LabAnchoredParameter;
  value: number;
  unit: string;
  testDate: string;
  sourceTable: string;
  sourceRecordId: string | null;
}

/**
 * Context for unified lab governance processing
 */
export interface UnifiedLabContext {
  userId: string;
  calibrationState: any; // From NodeContext
  isDiabetic: boolean;
  timestamp: string;
  /** NEW: EMR-centric clinical lab baselines (Priority 0) */
  clinicalLabBaselines?: Map<LabAnchoredParameter, ClinicalLabBaselineEntry>;
}

/**
 * rPPG signals for risk stratification
 */
export interface RPPGSignals {
  perfusionIndex: number;
  hr: number;
  hrv: { rmssd: number; lfHf: number };
  hydrationIndex: number;
  spo2: number;
  spo2Variability: number;
  sqiGlobal: number;
}

/**
 * Parameter anchor key mapping
 */
export const PARAMETER_ANCHOR_MAP: Record<LabAnchoredParameter, string> = {
  HB: 'hemoglobin',
  GLUCOSE: 'glucose',
  HBA1C: 'hbA1c',
  CHOLESTEROL: 'cholesterol',
  NA: 'sodium',
  K: 'potassium',
  CL: 'chloride',
  CA: 'calcium',
  MG: 'magnesium',
  CREATININE: 'creatinine',
  BUN: 'urea',
  EGFR: 'egfr',
};

/**
 * Parameter baseline key mapping (for baselines object)
 */
export const PARAMETER_BASELINE_MAP: Record<LabAnchoredParameter, string> = {
  HB: 'hemoglobinBaseline',
  GLUCOSE: 'glucoseBaseline',
  HBA1C: 'hba1cBaseline',
  CHOLESTEROL: 'cholesterolBaseline',
  NA: 'sodiumBaseline',
  K: 'potassiumBaseline',
  CL: 'chlorideBaseline',
  CA: 'calciumBaseline',
  MG: 'magnesiumBaseline',
  CREATININE: 'creatinineBaseline',
  BUN: 'ureaBaseline',
  EGFR: 'egfrBaseline',
};

/**
 * All lab-anchored parameters list
 */
export const ALL_LAB_PARAMETERS: LabAnchoredParameter[] = [
  'HB', 'GLUCOSE', 'HBA1C', 'CHOLESTEROL',
  'NA', 'K', 'CL', 'CA', 'MG',
  'CREATININE', 'BUN', 'EGFR'
];

/**
 * Parameter category mapping
 */
export const PARAMETER_CATEGORY_MAP: Record<LabAnchoredParameter, 'metabolic' | 'electrolytes' | 'renal'> = {
  HB: 'metabolic',
  GLUCOSE: 'metabolic',
  HBA1C: 'metabolic',
  CHOLESTEROL: 'metabolic',
  NA: 'electrolytes',
  K: 'electrolytes',
  CL: 'electrolytes',
  CA: 'electrolytes',
  MG: 'electrolytes',
  CREATININE: 'renal',
  BUN: 'renal',
  EGFR: 'renal',
};
