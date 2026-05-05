/**
 * SpectraSense 2.0 - Baseline Validity Governor
 * 
 * Enforces diabetic-aware validity windows with 6-month default for all parameters.
 * Only glucose for diabetic users has a strict 24-hour window.
 */

import { supabase } from '@/integrations/supabase/client';
import { secureLog } from '@/utils/secureLogger';
import { 
  OutputTier, 
  BaselineMetadata, 
  ValidityWindows,
  CalibrationSource 
} from './pefRegistry';

// ============================================================================
// VALIDITY WINDOWS (in days)
// ============================================================================

/**
 * Default validity windows - 6 months for everything except diabetic glucose (24h)
 */
export const VALIDITY_WINDOWS: Record<string, ValidityWindows> = {
  // Glucose: 24h for diabetics, 6 months for non-diabetics
  glucose: { diabetic: 1, nonDiabetic: 180 },
  
  // All other parameters: 6 months for everyone
  hba1c: { diabetic: 180, nonDiabetic: 180 },
  hemoglobin: { diabetic: 180, nonDiabetic: 180 },
  cholesterol: { diabetic: 180, nonDiabetic: 180 },
  bilirubin: { diabetic: 180, nonDiabetic: 180 },
  
  // Electrolytes
  sodium: { diabetic: 180, nonDiabetic: 180 },
  potassium: { diabetic: 180, nonDiabetic: 180 },
  chloride: { diabetic: 180, nonDiabetic: 180 },
  calcium: { diabetic: 180, nonDiabetic: 180 },
  magnesium: { diabetic: 180, nonDiabetic: 180 },
  
  // Renal
  creatinine: { diabetic: 180, nonDiabetic: 180 },
  urea: { diabetic: 180, nonDiabetic: 180 },
  egfr: { diabetic: 180, nonDiabetic: 180 },
  
  // Vitals (changed from 14 days to 6 months)
  hr: { diabetic: 180, nonDiabetic: 180 },
  hrv: { diabetic: 180, nonDiabetic: 180 },
  rr: { diabetic: 180, nonDiabetic: 180 },
  spo2: { diabetic: 180, nonDiabetic: 180 },
  bp: { diabetic: 180, nonDiabetic: 180 },
  bpSystolic: { diabetic: 180, nonDiabetic: 180 },
  bpDiastolic: { diabetic: 180, nonDiabetic: 180 },
};

/**
 * Soft recommendation threshold (days) - show recalibration hint after this
 */
export const RECALIBRATION_ADVISORY_DAYS = 30;

/**
 * Maximum stale window multiplier (e.g., 2x = 12 months for 6-month valid window)
 */
export const STALE_MULTIPLIER = 2;

// ============================================================================
// DIABETIC STATUS CHECK
// ============================================================================

/**
 * Check if user has diabetes condition from profiles.clinical, diagnoses, or ai_gcobi_parameters.clinical_data
 */
export async function checkDiabeticStatus(userId: string): Promise<boolean> {
  try {
    const diabetesKeywords = ['diabetes', 'diabetic', 't2dm', 't1dm', 'type 2', 'type 1'];
    
    // Check profiles.clinical JSON field
    const { data: profile } = await supabase
      .from('profiles')
      .select('clinical')
      .eq('id', userId)
      .maybeSingle();
    
    if (profile?.clinical) {
      const clinical = profile.clinical as Record<string, unknown>;
      // Check for diabetes flags in clinical JSON
      if (clinical.isDiabetic === true || clinical.hasDiabetes === true) {
        secureLog.log('🩺 Diabetic status: TRUE (from profiles.clinical)');
        return true;
      }
      // Check conditions array if present
      const conditions = (clinical.conditions as string[]) || (clinical.medicalConditions as string[]) || [];
      if (conditions.some((c: string) => diabetesKeywords.some(k => c.toLowerCase().includes(k)))) {
        secureLog.log('🩺 Diabetic status: TRUE (from profiles.clinical conditions)');
        return true;
      }
    }
    
    // Check diagnoses table (uses 'name' column, not 'diagnosis_name')
    const { data: diagnoses } = await supabase
      .from('diagnoses')
      .select('name, icd_code')
      .eq('user_id', userId);
    
    if (diagnoses && diagnoses.length > 0) {
      const hasDiabetes = diagnoses.some(d => {
        const diagnosisName = (d.name || '').toLowerCase();
        const code = (d.icd_code || '').toUpperCase();
        // E10-E14 are diabetes ICD-10 codes
        return diabetesKeywords.some(k => diagnosisName.includes(k)) || 
               code.startsWith('E10') || code.startsWith('E11') || 
               code.startsWith('E12') || code.startsWith('E13') || code.startsWith('E14');
      });
      
      if (hasDiabetes) {
        secureLog.log('🩺 Diabetic status: TRUE (from diagnoses table)');
        return true;
      }
    }
    
    // Check ai_gcobi_parameters clinical_data
    const { data: gcobi } = await supabase
      .from('ai_gcobi_parameters')
      .select('clinical_data')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    
    if (gcobi?.clinical_data) {
      const clinicalData = gcobi.clinical_data as Record<string, unknown>;
      if (clinicalData.isDiabetic === true || clinicalData.hasDiabetes === true) {
        secureLog.log('🩺 Diabetic status: TRUE (from clinical_data)');
        return true;
      }
      
      const conditions = (clinicalData.conditions as string[]) || [];
      const diabetesKeywords = ['diabetes', 'diabetic'];
      const hasDiabetes = conditions.some((c: string) => 
        diabetesKeywords.some(keyword => c.toLowerCase().includes(keyword))
      );
      
      if (hasDiabetes) {
        secureLog.log('🩺 Diabetic status: TRUE (from clinical_data conditions)');
        return true;
      }
    }
    
    secureLog.log('🩺 Diabetic status: FALSE');
    return false;
  } catch (error) {
    secureLog.error('Error checking diabetic status:', error);
    return false; // Default to non-diabetic on error
  }
}

// ============================================================================
// VALIDITY WINDOW FUNCTIONS
// ============================================================================

/**
 * Get validity window for a parameter based on diabetic status
 */
export function getValidityWindow(parameter: string, isDiabetic: boolean): number {
  const paramKey = parameter.toLowerCase();
  const windows = VALIDITY_WINDOWS[paramKey];
  
  if (!windows) {
    // Default to 6 months if parameter not found
    return 180;
  }
  
  return isDiabetic ? windows.diabetic : windows.nonDiabetic;
}

/**
 * Calculate days since baseline
 */
export function getDaysSinceBaseline(baselineDate: string | null | undefined): number | null {
  if (!baselineDate) return null;
  
  const baseline = new Date(baselineDate);
  const now = new Date();
  return Math.floor((now.getTime() - baseline.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Determine output tier based on baseline status
 */
export function getOutputTier(
  parameter: string,
  baselineDate: string | null | undefined,
  isDiabetic: boolean
): OutputTier {
  const daysSince = getDaysSinceBaseline(baselineDate);
  
  // No baseline = Tier 3
  if (daysSince === null) {
    return 3;
  }
  
  const maxAge = getValidityWindow(parameter, isDiabetic);
  const staleThreshold = maxAge * STALE_MULTIPLIER;
  
  // Very stale (> 2x validity window) = Tier 2
  if (daysSince > staleThreshold) {
    return 2;
  }
  
  // Stale (> validity window) = Tier 2
  if (daysSince > maxAge) {
    return 2;
  }
  
  // Valid but > 30 days = Tier 1.5 (advisory)
  if (daysSince > RECALIBRATION_ADVISORY_DAYS) {
    return 1.5;
  }
  
  // Fresh = Tier 1
  return 1;
}

/**
 * Get baseline validity status
 */
export function getBaselineStatus(
  parameter: string,
  baselineDate: string | null | undefined,
  isDiabetic: boolean
): {
  status: 'valid' | 'advisory' | 'stale' | 'missing';
  tier: OutputTier;
  daysSince: number | null;
  message: string;
} {
  const tier = getOutputTier(parameter, baselineDate, isDiabetic);
  const daysSince = getDaysSinceBaseline(baselineDate);
  
  switch (tier) {
    case 1:
      return {
        status: 'valid',
        tier,
        daysSince,
        message: 'Baseline valid and current',
      };
    
    case 1.5:
      return {
        status: 'advisory',
        tier,
        daysSince,
        message: 'Recalibrate for best accuracy',
      };
    
    case 2:
      return {
        status: 'stale',
        tier,
        daysSince,
        message: 'Recalibration recommended',
      };
    
    case 3:
    default:
      return {
        status: 'missing',
        tier: 3,
        daysSince: null,
        message: 'Lab baseline required for numeric estimate',
      };
  }
}

/**
 * Check if baseline is within validity window
 */
export function isWithinValidityWindow(
  parameter: string,
  baselineDate: string | null | undefined,
  isDiabetic: boolean
): boolean {
  const tier = getOutputTier(parameter, baselineDate, isDiabetic);
  return tier === 1 || tier === 1.5;
}

/**
 * Build baseline metadata for a parameter
 */
export function buildBaselineMetadata(
  parameter: string,
  value: number | null,
  measuredAt: string | null,
  source: CalibrationSource | null,
  isDiabetic: boolean
): BaselineMetadata | null {
  if (value === null || measuredAt === null) {
    return null;
  }
  
  const daysSince = getDaysSinceBaseline(measuredAt) ?? 0;
  const maxAge = getValidityWindow(parameter, isDiabetic);
  const tier = getOutputTier(parameter, measuredAt, isDiabetic);
  
  let validityStatus: 'valid' | 'advisory' | 'stale' | 'missing';
  switch (tier) {
    case 1: validityStatus = 'valid'; break;
    case 1.5: validityStatus = 'advisory'; break;
    case 2: validityStatus = 'stale'; break;
    default: validityStatus = 'missing';
  }
  
  const validUntil = new Date(measuredAt);
  validUntil.setDate(validUntil.getDate() + maxAge);
  
  return {
    value,
    measuredAt,
    source: source ?? 'SIGNAL_DERIVED',
    validityStatus,
    validUntil: validUntil.toISOString(),
    daysSinceBaseline: daysSince,
    showRecalibrationHint: daysSince > RECALIBRATION_ADVISORY_DAYS,
    isDiabeticWindow: isDiabetic && parameter.toLowerCase() === 'glucose',
  };
}

/**
 * Log baseline governor decision
 */
export function logBaselineDecision(
  parameter: string,
  tier: OutputTier,
  isDiabetic: boolean,
  daysSince: number | null
): void {
  const tierLabel = tier === 1 ? 'Tier 1 (Fresh)' :
                    tier === 1.5 ? 'Tier 1.5 (Advisory)' :
                    tier === 2 ? 'Tier 2 (Stale)' :
                    'Tier 3 (Signal-Only)';
  
  const window = getValidityWindow(parameter, isDiabetic);
  
  secureLog.log(`📊 BaselineGovernor: ${parameter}`, {
    tier: tierLabel,
    daysSince,
    validityWindow: `${window} days`,
    isDiabetic,
  });
}
