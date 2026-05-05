/**
 * AcuVital One ↔ Twinsphere Digital Twin Integration Service
 * 
 * Implements:
 * - Prompt 1: Core Architecture (service boundaries)
 * - Prompt 2: Data Flow Pipeline
 * - Prompt 5: Parameter Coverage Mapping
 * - Prompt 7: Safety & Guardrails Enforcement
 * - Prompt 10: Global Non-Negotiable Enforcement
 */

import { supabase } from '@/integrations/supabase/client';
import { logTwinsphereAudit, TwinsphereAuditEventType } from './twinsphereAudit';

// =====================================================
// TYPES
// =====================================================

export interface TwinsphereConsent {
  id: string;
  userId: string;
  isEnabled: boolean;
  consentType: 'explicit' | 'time_bound' | 'revoked';
  allowedCategories: string[];
  excludedParameters: string[];
  allowLongitudinalLearning: boolean;
  allowModeledInsights: boolean;
  allowAiInterpretation: boolean;
  aiInterpretationRole: 'patient' | 'physician';
  consentGrantedAt: string | null;
  consentExpiresAt: string | null;
  revokedAt: string | null;
}

export interface CalibrationThreshold {
  parameterType: string;
  parameterCategory: string;
  minConfidenceForSync: number;
  minCalibrationDepth: number;
  excludeIfUncalibrated: boolean;
  excludeIfLowConfidence: boolean;
}

export interface ParameterData {
  parameterType: string;
  category: string;
  value: number;
  confidence: number;
  calibrationDepth: number;
  timestamp: string;
  isCalibrated: boolean;
}

export interface TwinspherePayload {
  version: string;
  payloadType: 'calibrated_sync' | 'longitudinal_update' | 'insight_request';
  timeSeriesVectors: Record<string, number[]>;
  confidenceBands: Record<string, { min: number; max: number; confidence: number }>;
  calibrationState: Record<string, { depth: number; lastCalibrated: string | null }>;
  parameterCategories: string[];
  excludedParameters: string[];
  validationPassed: boolean;
  validationErrors: string[];
}

export interface TwinsphereInsight {
  id: string;
  insightType: 'deviation_alert' | 'trend_pattern' | 'baseline_shift' | 'modeled_trajectory';
  insightCategory: string;
  summary: string;
  details: Record<string, any>;
  calibrationDepth: number;
  confidenceScore: number;
  dataSufficiency: 'insufficient' | 'partial' | 'sufficient';
  inputParameters: string[];
  // Safety labels (Prompt 7)
  isAdvisory: true; // Always true
  isNonDiagnostic: true; // Always true
  isModeled: true; // Always true
  patientVisible: boolean;
  physicianVisible: boolean;
}

// =====================================================
// PARAMETER REGISTRY (Prompt 5)
// =====================================================

export const TWINSPHERE_PARAMETER_REGISTRY: Record<string, { 
  category: string; 
  description: string;
  requiresCalibration: boolean;
}> = {
  // Physiological
  heart_rate: { category: 'vital', description: 'Heart Rate', requiresCalibration: true },
  blood_pressure_systolic: { category: 'vital', description: 'Systolic BP', requiresCalibration: true },
  blood_pressure_diastolic: { category: 'vital', description: 'Diastolic BP', requiresCalibration: true },
  spo2: { category: 'vital', description: 'Oxygen Saturation', requiresCalibration: true },
  respiratory_rate: { category: 'vital', description: 'Respiratory Rate', requiresCalibration: true },
  temperature: { category: 'vital', description: 'Body Temperature', requiresCalibration: false },
  
  // Derived (HRV)
  hrv_sdnn: { category: 'derived', description: 'HRV SDNN', requiresCalibration: true },
  hrv_rmssd: { category: 'derived', description: 'HRV RMSSD', requiresCalibration: true },
  hrv_lf_hf_ratio: { category: 'derived', description: 'LF/HF Ratio', requiresCalibration: true },
  hrv_pnn50: { category: 'derived', description: 'pNN50', requiresCalibration: true },
  
  // Composite
  stress_index: { category: 'composite', description: 'Stress Index', requiresCalibration: false },
  recovery_score: { category: 'composite', description: 'Recovery Score', requiresCalibration: false },
  fatigue_indicator: { category: 'composite', description: 'Fatigue Indicator', requiresCalibration: false },
  cardiovascular_strain: { category: 'composite', description: 'CV Strain', requiresCalibration: false },
  autonomic_balance: { category: 'composite', description: 'Autonomic Balance', requiresCalibration: false },
  perfusion_index: { category: 'composite', description: 'Perfusion Index', requiresCalibration: false },
  
  // Contextual
  activity_baseline_hr: { category: 'contextual', description: 'Activity-Adjusted HR', requiresCalibration: false },
  circadian_factor: { category: 'contextual', description: 'Circadian Factor', requiresCalibration: false },
};

// =====================================================
// CONSENT MANAGEMENT (Prompt 3)
// =====================================================

export async function getTwinsphereConsent(userId: string): Promise<TwinsphereConsent | null> {
  const { data, error } = await supabase
    .from('acuvital_twinsphere_consent')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  
  if (error || !data) return null;
  
  return {
    id: data.id,
    userId: data.user_id,
    isEnabled: data.is_enabled,
    consentType: data.consent_type as TwinsphereConsent['consentType'],
    allowedCategories: data.allowed_categories || [],
    excludedParameters: data.excluded_parameters || [],
    allowLongitudinalLearning: data.allow_longitudinal_learning,
    allowModeledInsights: data.allow_modeled_insights,
    allowAiInterpretation: data.allow_ai_interpretation,
    aiInterpretationRole: data.ai_interpretation_role as 'patient' | 'physician',
    consentGrantedAt: data.consent_granted_at,
    consentExpiresAt: data.consent_expires_at,
    revokedAt: data.revoked_at,
  };
}

export async function grantTwinsphereConsent(
  userId: string,
  options: {
    categories: string[];
    allowLongitudinalLearning: boolean;
    allowModeledInsights: boolean;
    allowAiInterpretation: boolean;
    expiresAt?: string;
  }
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('acuvital_twinsphere_consent')
      .upsert({
        user_id: userId,
        is_enabled: true,
        consent_type: options.expiresAt ? 'time_bound' : 'explicit',
        consent_granted_at: new Date().toISOString(),
        consent_expires_at: options.expiresAt || null,
        allowed_categories: options.categories,
        allow_longitudinal_learning: options.allowLongitudinalLearning,
        allow_modeled_insights: options.allowModeledInsights,
        allow_ai_interpretation: options.allowAiInterpretation,
        revoked_at: null,
        revocation_reason: null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });
    
    if (error) throw error;
    
    // Audit log
    await logTwinsphereAudit(userId, 'consent_granted', {
      categories: options.categories,
      allowLongitudinalLearning: options.allowLongitudinalLearning,
      allowModeledInsights: options.allowModeledInsights,
    });
    
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function revokeTwinsphereConsent(
  userId: string,
  reason: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('acuvital_twinsphere_consent')
      .update({
        is_enabled: false,
        consent_type: 'revoked',
        revoked_at: new Date().toISOString(),
        revocation_reason: reason,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId);
    
    if (error) throw error;
    
    // Audit log
    await logTwinsphereAudit(userId, 'consent_revoked', { reason });
    
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deleteTwinsphereData(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Delete in order: insights, payloads, consent
    await supabase.from('acuvital_twinsphere_insights').delete().eq('user_id', userId);
    await supabase.from('acuvital_twinsphere_payloads').delete().eq('user_id', userId);
    await supabase.from('acuvital_twinsphere_consent').delete().eq('user_id', userId);
    
    // Audit log (kept for compliance)
    await logTwinsphereAudit(userId, 'twin_deleted', { action: 'full_deletion' });
    
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

// =====================================================
// CALIBRATION THRESHOLDS (Prompt 5)
// =====================================================

export async function getCalibrationThresholds(): Promise<Map<string, CalibrationThreshold>> {
  const { data, error } = await supabase
    .from('acuvital_calibration_thresholds')
    .select('*');
  
  const thresholds = new Map<string, CalibrationThreshold>();
  
  if (!error && data) {
    for (const row of data) {
      thresholds.set(row.parameter_type, {
        parameterType: row.parameter_type,
        parameterCategory: row.parameter_category,
        minConfidenceForSync: Number(row.min_confidence_for_sync),
        minCalibrationDepth: Number(row.min_calibration_depth),
        excludeIfUncalibrated: row.exclude_if_uncalibrated,
        excludeIfLowConfidence: row.exclude_if_low_confidence,
      });
    }
  }
  
  return thresholds;
}

// =====================================================
// PAYLOAD VALIDATION (Prompt 4 & 10)
// =====================================================

export async function validatePayloadForSync(
  userId: string,
  parameters: ParameterData[]
): Promise<{ 
  validParameters: ParameterData[]; 
  excludedParameters: ParameterData[]; 
  validationErrors: string[];
}> {
  const consent = await getTwinsphereConsent(userId);
  const thresholds = await getCalibrationThresholds();
  
  const validParameters: ParameterData[] = [];
  const excludedParameters: ParameterData[] = [];
  const validationErrors: string[] = [];
  
  // GLOBAL ENFORCEMENT (Prompt 10): No consent = no data
  if (!consent || !consent.isEnabled) {
    validationErrors.push('Twinsphere consent not granted');
    return { validParameters: [], excludedParameters: parameters, validationErrors };
  }
  
  // Check consent expiry
  if (consent.consentExpiresAt && new Date(consent.consentExpiresAt) < new Date()) {
    validationErrors.push('Twinsphere consent has expired');
    return { validParameters: [], excludedParameters: parameters, validationErrors };
  }
  
  for (const param of parameters) {
    // Check category allowed
    if (!consent.allowedCategories.includes(param.category)) {
      excludedParameters.push(param);
      continue;
    }
    
    // Check parameter not excluded
    if (consent.excludedParameters.includes(param.parameterType)) {
      excludedParameters.push(param);
      continue;
    }
    
    // Get threshold
    const threshold = thresholds.get(param.parameterType);
    if (threshold) {
      // Check confidence threshold
      if (threshold.excludeIfLowConfidence && param.confidence < threshold.minConfidenceForSync) {
        excludedParameters.push(param);
        validationErrors.push(`${param.parameterType}: confidence below threshold (${param.confidence.toFixed(2)} < ${threshold.minConfidenceForSync})`);
        continue;
      }
      
      // Check calibration depth
      if (threshold.excludeIfUncalibrated && param.calibrationDepth < threshold.minCalibrationDepth) {
        excludedParameters.push(param);
        validationErrors.push(`${param.parameterType}: calibration depth below threshold (${param.calibrationDepth.toFixed(2)} < ${threshold.minCalibrationDepth})`);
        continue;
      }
    }
    
    // Passed all checks
    validParameters.push(param);
  }
  
  return { validParameters, excludedParameters, validationErrors };
}

// =====================================================
// DATA SYNC PIPELINE (Prompt 2)
// =====================================================

export async function syncToTwinsphere(
  userId: string,
  parameters: ParameterData[],
  sourceSystem: 'acuvital_one' = 'acuvital_one'
): Promise<{ success: boolean; payloadId?: string; error?: string }> {
  // RFC-001 Enforcement: Only accept data from AcuVital One
  if (sourceSystem !== 'acuvital_one') {
    console.warn('⚠️ TwinSphere sync rejected: Only AcuVital One data accepted');
    return { success: false, error: 'Invalid data source - only AcuVital One data is accepted' };
  }
  try {
    // Step 1: Validate consent and parameters
    const { validParameters, excludedParameters, validationErrors } = await validatePayloadForSync(userId, parameters);
    
    if (validParameters.length === 0) {
      return { success: false, error: 'No valid parameters to sync after validation' };
    }
    
    // Step 2: Get consent for reference
    const consent = await getTwinsphereConsent(userId);
    if (!consent) {
      return { success: false, error: 'Consent not found' };
    }
    
    // Step 3: Build payload
    const timeSeriesVectors: Record<string, number[]> = {};
    const confidenceBands: Record<string, { min: number; max: number; confidence: number }> = {};
    const calibrationState: Record<string, { depth: number; lastCalibrated: string | null }> = {};
    const categories = new Set<string>();
    
    for (const param of validParameters) {
      timeSeriesVectors[param.parameterType] = [param.value];
      confidenceBands[param.parameterType] = {
        min: param.value * (1 - (1 - param.confidence) * 0.1),
        max: param.value * (1 + (1 - param.confidence) * 0.1),
        confidence: param.confidence,
      };
      calibrationState[param.parameterType] = {
        depth: param.calibrationDepth,
        lastCalibrated: param.isCalibrated ? param.timestamp : null,
      };
      categories.add(param.category);
    }
    
    const payload: TwinspherePayload = {
      version: '1.0.0',
      payloadType: 'calibrated_sync',
      timeSeriesVectors,
      confidenceBands,
      calibrationState,
      parameterCategories: Array.from(categories),
      excludedParameters: excludedParameters.map(p => p.parameterType),
      validationPassed: validationErrors.length === 0,
      validationErrors,
    };
    
    // Step 4: Save payload
    const { data, error } = await supabase
      .from('acuvital_twinsphere_payloads')
      .insert({
        user_id: userId,
        consent_id: consent.id,
        payload_version: payload.version,
        payload_type: payload.payloadType,
        time_series_vectors: payload.timeSeriesVectors,
        confidence_bands: payload.confidenceBands,
        calibration_state: payload.calibrationState,
        parameter_categories: payload.parameterCategories,
        validation_passed: payload.validationPassed,
        validation_errors: payload.validationErrors,
        sync_status: 'sent',
        synced_at: new Date().toISOString(),
      })
      .select('id')
      .single();
    
    if (error) throw error;
    
    // Step 5: Update consent sync count
    await supabase
      .from('acuvital_twinsphere_consent')
      .update({
        last_sync_at: new Date().toISOString(),
        sync_count: consent.isEnabled ? (consent as any).sync_count + 1 : 1,
      })
      .eq('user_id', userId);
    
    // Step 6: Audit log
    await logTwinsphereAudit(userId, 'data_sent', {
      payloadId: data.id,
      parameterCount: validParameters.length,
      excludedCount: excludedParameters.length,
    });
    
    return { success: true, payloadId: data.id };
  } catch (err: any) {
    // Log sync failure
    await logTwinsphereAudit(userId, 'sync_failed', { error: err.message });
    return { success: false, error: err.message };
  }
}

// =====================================================
// INSIGHT HANDLING (Prompt 6 & 7)
// =====================================================

export async function getLatestInsights(
  userId: string,
  role: 'patient' | 'physician'
): Promise<TwinsphereInsight[]> {
  const consent = await getTwinsphereConsent(userId);
  
  // GLOBAL ENFORCEMENT: No consent = no insights
  if (!consent || !consent.isEnabled || !consent.allowModeledInsights) {
    return [];
  }
  
  const visibilityColumn = role === 'patient' ? 'patient_visible' : 'physician_visible';
  
  const { data, error } = await supabase
    .from('acuvital_twinsphere_insights')
    .select('*')
    .eq('user_id', userId)
    .eq(visibilityColumn, true)
    .order('created_at', { ascending: false })
    .limit(10);
  
  if (error || !data) return [];
  
  return data.map(row => ({
    id: row.id,
    insightType: row.insight_type as TwinsphereInsight['insightType'],
    insightCategory: row.insight_category || '',
    summary: row.insight_summary || '',
    details: (row.insight_details as Record<string, any>) || {},
    calibrationDepth: Number(row.calibration_depth) || 0,
    confidenceScore: Number(row.confidence_score) || 0,
    dataSufficiency: (row.data_sufficiency as TwinsphereInsight['dataSufficiency']) || 'insufficient',
    inputParameters: row.input_parameters || [],
    // SAFETY LABELS - Always enforced (Prompt 7)
    isAdvisory: true,
    isNonDiagnostic: true,
    isModeled: true,
    patientVisible: row.patient_visible,
    physicianVisible: row.physician_visible,
  }));
}

// =====================================================
// GUARDRAIL VALIDATION (Prompt 7)
// =====================================================

export function validateInsightGuardrails(insight: Partial<TwinsphereInsight>): {
  valid: boolean;
  violations: string[];
} {
  const violations: string[] = [];
  
  // Rule 1: Must be labeled as "Modeled Insight"
  if (insight.isModeled !== true) {
    violations.push('Insight must be labeled as modeled');
  }
  
  // Rule 2: Must be advisory only
  if (insight.isAdvisory !== true) {
    violations.push('Insight must be advisory only');
  }
  
  // Rule 3: Must be non-diagnostic
  if (insight.isNonDiagnostic !== true) {
    violations.push('Insight must be non-diagnostic');
  }
  
  // Rule 4: Must include calibration depth
  if (typeof insight.calibrationDepth !== 'number') {
    violations.push('Insight must include calibration depth');
  }
  
  // Rule 5: Must include confidence score
  if (typeof insight.confidenceScore !== 'number') {
    violations.push('Insight must include confidence score');
  }
  
  // Rule 6: Must include data sufficiency indicator
  if (!['insufficient', 'partial', 'sufficient'].includes(insight.dataSufficiency || '')) {
    violations.push('Insight must include data sufficiency indicator');
  }
  
  return {
    valid: violations.length === 0,
    violations,
  };
}

// =====================================================
// LONGITUDINAL LEARNING (Prompt 8)
// =====================================================

export interface LongitudinalState {
  userId: string;
  baselineMaturity: number; // 0-1, how established baselines are
  deviationSensitivity: number; // 0-1, how sensitive to deviations
  falsePositiveRate: number; // historical false positive rate
  crossParameterCoherence: number; // 0-1, how consistent parameters are
  lastUpdated: string;
}

export async function getLongitudinalState(userId: string): Promise<LongitudinalState | null> {
  const consent = await getTwinsphereConsent(userId);
  
  // GLOBAL ENFORCEMENT: Longitudinal learning requires explicit consent
  if (!consent || !consent.isEnabled || !consent.allowLongitudinalLearning) {
    return null;
  }
  
  // Get historical payloads to compute state
  const { data, error } = await supabase
    .from('acuvital_twinsphere_payloads')
    .select('created_at, calibration_state, confidence_bands')
    .eq('user_id', userId)
    .eq('sync_status', 'sent')
    .order('created_at', { ascending: false })
    .limit(100);
  
  if (error || !data || data.length === 0) return null;
  
  // Compute longitudinal metrics
  const payloadCount = data.length;
  const avgCalibrationDepth = data.reduce((sum, p) => {
    const state = p.calibration_state as Record<string, { depth: number }>;
    const depths = Object.values(state).map(s => s.depth);
    return sum + (depths.length > 0 ? depths.reduce((a, b) => a + b, 0) / depths.length : 0);
  }, 0) / payloadCount;
  
  const avgConfidence = data.reduce((sum, p) => {
    const bands = p.confidence_bands as Record<string, { confidence: number }>;
    const confs = Object.values(bands).map(b => b.confidence);
    return sum + (confs.length > 0 ? confs.reduce((a, b) => a + b, 0) / confs.length : 0);
  }, 0) / payloadCount;
  
  return {
    userId,
    baselineMaturity: Math.min(1, payloadCount / 50), // Matures after 50 syncs
    deviationSensitivity: avgCalibrationDepth,
    falsePositiveRate: Math.max(0, 0.3 - avgConfidence * 0.3), // Lower with higher confidence
    crossParameterCoherence: avgConfidence,
    lastUpdated: data[0].created_at,
  };
}
