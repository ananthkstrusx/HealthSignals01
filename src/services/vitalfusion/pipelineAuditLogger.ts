/**
 * Pipeline Audit Logger
 * Comprehensive raw vs processed value logging for VitalFusion AI
 * 
 * Captures values at TWO critical points:
 * 1. Raw Node Output: Values from domain nodes BEFORE governance/stabilization
 * 2. Final Processed Output: Values AFTER governance rules, bounds checking, suppression
 * 
 * Supports HIPAA/PDPA compliance, debugging, and suppression analysis
 * 
 * @version 2.0.0
 */

import { supabase } from '@/integrations/supabase/client';

// ============================================
// TYPES
// ============================================

export interface RawVitals {
  hr: number | null;
  hrv_rmssd: number | null;
  hrv_lf_hf: number | null;
  spo2: number | null;
  rr: number | null;
  perfusion_index: number | null;
  confidence: number;
}

export interface RawBloodPressure {
  sbp: number | null;
  dbp: number | null;
  map: number | null;
  pulse_pressure: number | null;
  confidence: number;
}

export interface RawRespiratory {
  rr: number | null;
  confidence: number;
}

export interface RawBiomarkers {
  hemoglobin: number | null;
  bilirubin: number | null;
  cholesterol: number | null;
  melanin_index: number | null;
  confidence: number;
}

export interface RawMetabolic {
  glucose: number | null;
  hba1c: number | null;
  fasting_state: string;
  confidence: number;
}

export interface RawElectrolytes {
  sodium: number | null;
  potassium: number | null;
  chloride: number | null;
  calcium: number | null;
  magnesium: number | null;
  confidence: number;
}

export interface RawRenal {
  creatinine_risk: number | null;
  urea_risk: number | null;
  egfr: number | null;
  hydration_index: number | null;
  confidence: number;
}

export interface RawCognitive {
  fatigue: number | null;
  attention: number | null;
  stress: number | null;
  alertness: number | null;
  cognitive_reserve: number | null;
  confidence: number;
}

export interface RawCircadian {
  stability_index: number | null;
  sleep_debt: number | null;
  phase_alignment: number | null;
  chronotype: string;
  current_phase: string;
  confidence: number;
}

export interface RawTemperature {
  core_temp_c: number | null;
  skin_temp_c: number | null;
  thermal_variability: number | null;
  fever_risk: string;
  confidence: number;
}

export interface RawInflammation {
  crp_estimate: number | null;
  inflammation_proxy: number | null;
  inflammatory_state: string;
  autonomic_inflammation_index: number | null;
  confidence: number;
}

export interface SuppressionReason {
  parameter: string;
  reason: string;
  original_value: number | null;
  threshold?: string;
  governance_rule?: string;
}

export interface PipelineAuditData {
  sessionId: string;
  scanTimestamp: Date;
  
  // Signal Quality
  sqiGlobal: number;
  sqiPerRoi: Record<string, number>;
  
  // Raw outputs (pre-governance)
  rawVitals: RawVitals | null;
  rawBloodPressure: RawBloodPressure | null;
  rawRespiratory: RawRespiratory | null;
  rawBiomarkers: RawBiomarkers | null;
  rawMetabolic: RawMetabolic | null;
  rawElectrolytes: RawElectrolytes | null;
  rawRenal: RawRenal | null;
  rawCognitive: RawCognitive | null;
  rawCircadian: RawCircadian | null;
  rawTemperature: RawTemperature | null;
  rawInflammation: RawInflammation | null;
  
  // Processed outputs (post-governance)
  processedVitals: Partial<RawVitals> | null;
  processedBloodPressure: Partial<RawBloodPressure> | null;
  processedRespiratory: Partial<RawRespiratory> | null;
  processedBiomarkers: Partial<RawBiomarkers> | null;
  processedMetabolic: Partial<RawMetabolic> | null;
  processedElectrolytes: Partial<RawElectrolytes> | null;
  processedRenal: Partial<RawRenal> | null;
  processedCognitive: Partial<RawCognitive> | null;
  processedCircadian: Partial<RawCircadian> | null;
  processedTemperature: Partial<RawTemperature> | null;
  processedInflammation: Partial<RawInflammation> | null;
  
  // Suppression reasons per domain
  vitalsSuppressionReasons: SuppressionReason[];
  bpSuppressionReasons: SuppressionReason[];
  rrSuppressionReasons: SuppressionReason[];
  biomarkersSuppressionReasons: SuppressionReason[];
  metabolicSuppressionReasons: SuppressionReason[];
  electrolytesSuppressionReasons: SuppressionReason[];
  renalSuppressionReasons: SuppressionReason[];
  cognitiveSuppressionReasons: SuppressionReason[];
  circadianSuppressionReasons: SuppressionReason[];
  temperatureSuppressionReasons: SuppressionReason[];
  inflammationSuppressionReasons: SuppressionReason[];
  
  // Governance metadata
  governanceRulesApplied: string[];
  determinismInputHash: string;
  determinismOutputHash: string;
  processingTimeMs: number;
  pipelineVersion: string;
}

// ============================================
// AUDIT BUFFER (in-memory for current session)
// ============================================

const auditBuffer: PipelineAuditData[] = [];
const MAX_BUFFER_SIZE = 100;

// ============================================
// HASH COMPUTATION
// ============================================

function computeHash(data: unknown): string {
  const str = JSON.stringify(data, (key, value) => {
    if (key === 'timestamp' || key === 'scanTimestamp') return undefined;
    if (typeof value === 'number') return Math.round(value * 1000) / 1000;
    return value;
  });
  
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

// ============================================
// CREATE AUDIT DATA
// ============================================

export function createAuditData(sessionId: string): PipelineAuditData {
  return {
    sessionId,
    scanTimestamp: new Date(),
    sqiGlobal: 0,
    sqiPerRoi: {},
    rawVitals: null,
    rawBloodPressure: null,
    rawRespiratory: null,
    rawBiomarkers: null,
    rawMetabolic: null,
    rawElectrolytes: null,
    rawRenal: null,
    rawCognitive: null,
    rawCircadian: null,
    rawTemperature: null,
    rawInflammation: null,
    processedVitals: null,
    processedBloodPressure: null,
    processedRespiratory: null,
    processedBiomarkers: null,
    processedMetabolic: null,
    processedElectrolytes: null,
    processedRenal: null,
    processedCognitive: null,
    processedCircadian: null,
    processedTemperature: null,
    processedInflammation: null,
    vitalsSuppressionReasons: [],
    bpSuppressionReasons: [],
    rrSuppressionReasons: [],
    biomarkersSuppressionReasons: [],
    metabolicSuppressionReasons: [],
    electrolytesSuppressionReasons: [],
    renalSuppressionReasons: [],
    cognitiveSuppressionReasons: [],
    circadianSuppressionReasons: [],
    temperatureSuppressionReasons: [],
    inflammationSuppressionReasons: [],
    governanceRulesApplied: [],
    determinismInputHash: '',
    determinismOutputHash: '',
    processingTimeMs: 0,
    pipelineVersion: '2.0.0',
  };
}

// ============================================
// CAPTURE RAW OUTPUTS
// ============================================

export function captureRawVitals(
  auditData: PipelineAuditData,
  hr: number | null,
  hrvRmssd: number | null,
  hrvLfHf: number | null,
  spo2: number | null,
  rr: number | null,
  perfusionIndex: number | null,
  confidence: number
): void {
  auditData.rawVitals = {
    hr,
    hrv_rmssd: hrvRmssd,
    hrv_lf_hf: hrvLfHf,
    spo2,
    rr,
    perfusion_index: perfusionIndex,
    confidence,
  };
  console.log('[PipelineAudit] Raw vitals captured:', auditData.rawVitals);
}

export function captureRawBloodPressure(
  auditData: PipelineAuditData,
  sbp: number | null,
  dbp: number | null,
  map: number | null,
  pulsePressure: number | null,
  confidence: number
): void {
  auditData.rawBloodPressure = {
    sbp,
    dbp,
    map,
    pulse_pressure: pulsePressure,
    confidence,
  };
  console.log('[PipelineAudit] Raw blood pressure captured:', auditData.rawBloodPressure);
}

export function captureRawRespiratory(
  auditData: PipelineAuditData,
  rr: number | null,
  confidence: number
): void {
  auditData.rawRespiratory = {
    rr,
    confidence,
  };
}

export function captureRawBiomarkers(
  auditData: PipelineAuditData,
  hemoglobin: number | null,
  bilirubin: number | null,
  cholesterol: number | null,
  melaninIndex: number | null,
  confidence: number
): void {
  auditData.rawBiomarkers = {
    hemoglobin,
    bilirubin,
    cholesterol,
    melanin_index: melaninIndex,
    confidence,
  };
  console.log('[PipelineAudit] Raw biomarkers captured:', auditData.rawBiomarkers);
}

export function captureRawMetabolic(
  auditData: PipelineAuditData,
  glucose: number | null,
  hba1c: number | null,
  fastingState: string,
  confidence: number
): void {
  auditData.rawMetabolic = {
    glucose,
    hba1c,
    fasting_state: fastingState,
    confidence,
  };
  console.log('[PipelineAudit] Raw metabolic captured:', auditData.rawMetabolic);
}

export function captureRawElectrolytes(
  auditData: PipelineAuditData,
  sodium: number | null,
  potassium: number | null,
  chloride: number | null,
  calcium: number | null,
  magnesium: number | null,
  confidence: number
): void {
  auditData.rawElectrolytes = {
    sodium,
    potassium,
    chloride,
    calcium,
    magnesium,
    confidence,
  };
  console.log('[PipelineAudit] Raw electrolytes captured:', auditData.rawElectrolytes);
}

export function captureRawRenal(
  auditData: PipelineAuditData,
  creatinineRisk: number | null,
  ureaRisk: number | null,
  egfr: number | null,
  hydrationIndex: number | null,
  confidence: number
): void {
  auditData.rawRenal = {
    creatinine_risk: creatinineRisk,
    urea_risk: ureaRisk,
    egfr,
    hydration_index: hydrationIndex,
    confidence,
  };
  console.log('[PipelineAudit] Raw renal captured:', auditData.rawRenal);
}

export function captureRawCognitive(
  auditData: PipelineAuditData,
  fatigue: number | null,
  attention: number | null,
  stress: number | null,
  alertness: number | null,
  cognitiveReserve: number | null,
  confidence: number
): void {
  auditData.rawCognitive = {
    fatigue,
    attention,
    stress,
    alertness,
    cognitive_reserve: cognitiveReserve,
    confidence,
  };
  console.log('[PipelineAudit] Raw cognitive captured:', auditData.rawCognitive);
}

export function captureRawCircadian(
  auditData: PipelineAuditData,
  stabilityIndex: number | null,
  sleepDebt: number | null,
  phaseAlignment: number | null,
  chronotype: string,
  currentPhase: string,
  confidence: number
): void {
  auditData.rawCircadian = {
    stability_index: stabilityIndex,
    sleep_debt: sleepDebt,
    phase_alignment: phaseAlignment,
    chronotype,
    current_phase: currentPhase,
    confidence,
  };
  console.log('[PipelineAudit] Raw circadian captured:', auditData.rawCircadian);
}

export function captureRawTemperature(
  auditData: PipelineAuditData,
  coreTempC: number | null,
  skinTempC: number | null,
  thermalVariability: number | null,
  feverRisk: string,
  confidence: number
): void {
  auditData.rawTemperature = {
    core_temp_c: coreTempC,
    skin_temp_c: skinTempC,
    thermal_variability: thermalVariability,
    fever_risk: feverRisk,
    confidence,
  };
  console.log('[PipelineAudit] Raw temperature captured:', auditData.rawTemperature);
}

export function captureRawInflammation(
  auditData: PipelineAuditData,
  crpEstimate: number | null,
  inflammationProxy: number | null,
  inflammatoryState: string,
  autonomicInflammationIndex: number | null,
  confidence: number
): void {
  auditData.rawInflammation = {
    crp_estimate: crpEstimate,
    inflammation_proxy: inflammationProxy,
    inflammatory_state: inflammatoryState,
    autonomic_inflammation_index: autonomicInflammationIndex,
    confidence,
  };
  console.log('[PipelineAudit] Raw inflammation captured:', auditData.rawInflammation);
}

// ============================================
// CAPTURE PROCESSED OUTPUTS & SUPPRESSIONS
// ============================================

export function captureProcessedVitals(
  auditData: PipelineAuditData,
  processed: Partial<RawVitals>,
  suppressions: SuppressionReason[]
): void {
  auditData.processedVitals = processed;
  auditData.vitalsSuppressionReasons = suppressions;
}

export function captureProcessedBloodPressure(
  auditData: PipelineAuditData,
  processed: Partial<RawBloodPressure>,
  suppressions: SuppressionReason[]
): void {
  auditData.processedBloodPressure = processed;
  auditData.bpSuppressionReasons = suppressions;
}

export function captureProcessedRespiratory(
  auditData: PipelineAuditData,
  processed: Partial<RawRespiratory>,
  suppressions: SuppressionReason[]
): void {
  auditData.processedRespiratory = processed;
  auditData.rrSuppressionReasons = suppressions;
}

export function captureProcessedBiomarkers(
  auditData: PipelineAuditData,
  processed: Partial<RawBiomarkers>,
  suppressions: SuppressionReason[]
): void {
  auditData.processedBiomarkers = processed;
  auditData.biomarkersSuppressionReasons = suppressions;
}

export function captureProcessedMetabolic(
  auditData: PipelineAuditData,
  processed: Partial<RawMetabolic>,
  suppressions: SuppressionReason[]
): void {
  auditData.processedMetabolic = processed;
  auditData.metabolicSuppressionReasons = suppressions;
}

export function captureProcessedElectrolytes(
  auditData: PipelineAuditData,
  processed: Partial<RawElectrolytes>,
  suppressions: SuppressionReason[]
): void {
  auditData.processedElectrolytes = processed;
  auditData.electrolytesSuppressionReasons = suppressions;
}

export function captureProcessedRenal(
  auditData: PipelineAuditData,
  processed: Partial<RawRenal>,
  suppressions: SuppressionReason[]
): void {
  auditData.processedRenal = processed;
  auditData.renalSuppressionReasons = suppressions;
}

export function captureProcessedCognitive(
  auditData: PipelineAuditData,
  processed: Partial<RawCognitive>,
  suppressions: SuppressionReason[]
): void {
  auditData.processedCognitive = processed;
  auditData.cognitiveSuppressionReasons = suppressions;
}

export function captureProcessedCircadian(
  auditData: PipelineAuditData,
  processed: Partial<RawCircadian>,
  suppressions: SuppressionReason[]
): void {
  auditData.processedCircadian = processed;
  auditData.circadianSuppressionReasons = suppressions;
}

export function captureProcessedTemperature(
  auditData: PipelineAuditData,
  processed: Partial<RawTemperature>,
  suppressions: SuppressionReason[]
): void {
  auditData.processedTemperature = processed;
  auditData.temperatureSuppressionReasons = suppressions;
}

export function captureProcessedInflammation(
  auditData: PipelineAuditData,
  processed: Partial<RawInflammation>,
  suppressions: SuppressionReason[]
): void {
  auditData.processedInflammation = processed;
  auditData.inflammationSuppressionReasons = suppressions;
}

// ============================================
// FINALIZE & SAVE
// ============================================

export function finalizeAudit(
  auditData: PipelineAuditData,
  sqiGlobal: number,
  sqiPerRoi: Record<string, number>,
  governanceRulesApplied: string[],
  processingTimeMs: number
): void {
  auditData.sqiGlobal = sqiGlobal;
  auditData.sqiPerRoi = sqiPerRoi;
  auditData.governanceRulesApplied = governanceRulesApplied;
  auditData.processingTimeMs = processingTimeMs;
  
  // Compute determinism hashes
  const rawData = {
    vitals: auditData.rawVitals,
    bp: auditData.rawBloodPressure,
    respiratory: auditData.rawRespiratory,
    biomarkers: auditData.rawBiomarkers,
    metabolic: auditData.rawMetabolic,
    electrolytes: auditData.rawElectrolytes,
    renal: auditData.rawRenal,
    cognitive: auditData.rawCognitive,
    circadian: auditData.rawCircadian,
    temperature: auditData.rawTemperature,
    inflammation: auditData.rawInflammation,
  };
  
  const processedData = {
    vitals: auditData.processedVitals,
    bp: auditData.processedBloodPressure,
    respiratory: auditData.processedRespiratory,
    biomarkers: auditData.processedBiomarkers,
    metabolic: auditData.processedMetabolic,
    electrolytes: auditData.processedElectrolytes,
    renal: auditData.processedRenal,
    cognitive: auditData.processedCognitive,
    circadian: auditData.processedCircadian,
    temperature: auditData.processedTemperature,
    inflammation: auditData.processedInflammation,
  };
  
  auditData.determinismInputHash = computeHash(rawData);
  auditData.determinismOutputHash = computeHash(processedData);
  
  // Add to buffer
  auditBuffer.push(auditData);
  if (auditBuffer.length > MAX_BUFFER_SIZE) {
    auditBuffer.shift();
  }
  
  console.log('[PipelineAudit] Audit finalized:', {
    session: auditData.sessionId,
    inputHash: auditData.determinismInputHash,
    outputHash: auditData.determinismOutputHash,
    suppressedDomains: countSuppressedDomains(auditData),
    rulesApplied: governanceRulesApplied.length,
  });
}

function countSuppressedDomains(auditData: PipelineAuditData): number {
  let count = 0;
  if (auditData.vitalsSuppressionReasons.length > 0) count++;
  if (auditData.bpSuppressionReasons.length > 0) count++;
  if (auditData.biomarkersSuppressionReasons.length > 0) count++;
  if (auditData.metabolicSuppressionReasons.length > 0) count++;
  if (auditData.electrolytesSuppressionReasons.length > 0) count++;
  if (auditData.renalSuppressionReasons.length > 0) count++;
  if (auditData.cognitiveSuppressionReasons.length > 0) count++;
  if (auditData.circadianSuppressionReasons.length > 0) count++;
  if (auditData.temperatureSuppressionReasons.length > 0) count++;
  if (auditData.inflammationSuppressionReasons.length > 0) count++;
  return count;
}

// ============================================
// DATABASE PERSISTENCE
// ============================================

export async function savePipelineAudit(
  userId: string,
  auditData: PipelineAuditData
): Promise<{ success: boolean; error?: string }> {
  try {
    // Using 'as any' because table types may not be regenerated yet after migration
    const { error } = await (supabase as any)
      .from('vitalfusion_pipeline_audit')
      .insert({
        user_id: userId,
        session_id: auditData.sessionId,
        scan_timestamp: auditData.scanTimestamp.toISOString(),
        sqi_global: auditData.sqiGlobal,
        sqi_per_roi: auditData.sqiPerRoi,
        raw_vitals: auditData.rawVitals,
        processed_vitals: auditData.processedVitals,
        vitals_suppression_reason: auditData.vitalsSuppressionReasons,
        raw_blood_pressure: auditData.rawBloodPressure,
        processed_blood_pressure: auditData.processedBloodPressure,
        bp_suppression_reason: auditData.bpSuppressionReasons,
        raw_respiratory: auditData.rawRespiratory,
        processed_respiratory: auditData.processedRespiratory,
        rr_suppression_reason: auditData.rrSuppressionReasons,
        raw_biomarkers: auditData.rawBiomarkers,
        processed_biomarkers: auditData.processedBiomarkers,
        biomarkers_suppression_reason: auditData.biomarkersSuppressionReasons,
        raw_metabolic: auditData.rawMetabolic,
        processed_metabolic: auditData.processedMetabolic,
        metabolic_suppression_reason: auditData.metabolicSuppressionReasons,
        raw_electrolytes: auditData.rawElectrolytes,
        processed_electrolytes: auditData.processedElectrolytes,
        electrolytes_suppression_reason: auditData.electrolytesSuppressionReasons,
        raw_renal: auditData.rawRenal,
        processed_renal: auditData.processedRenal,
        renal_suppression_reason: auditData.renalSuppressionReasons,
        raw_cognitive: auditData.rawCognitive,
        processed_cognitive: auditData.processedCognitive,
        cognitive_suppression_reason: auditData.cognitiveSuppressionReasons,
        raw_circadian: auditData.rawCircadian,
        processed_circadian: auditData.processedCircadian,
        circadian_suppression_reason: auditData.circadianSuppressionReasons,
        raw_temperature: auditData.rawTemperature,
        processed_temperature: auditData.processedTemperature,
        temperature_suppression_reason: auditData.temperatureSuppressionReasons,
        raw_inflammation: auditData.rawInflammation,
        processed_inflammation: auditData.processedInflammation,
        inflammation_suppression_reason: auditData.inflammationSuppressionReasons,
        governance_rules_applied: auditData.governanceRulesApplied,
        determinism_input_hash: auditData.determinismInputHash,
        determinism_output_hash: auditData.determinismOutputHash,
        processing_time_ms: auditData.processingTimeMs,
        pipeline_version: auditData.pipelineVersion,
      });

    if (error) {
      console.error('[PipelineAudit] Failed to save:', error);
      return { success: false, error: error.message };
    }

    console.log('[PipelineAudit] Saved to database:', auditData.sessionId);
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[PipelineAudit] Exception:', message);
    return { success: false, error: message };
  }
}

// ============================================
// QUERY FUNCTIONS
// ============================================

export async function fetchPipelineAudits(
  userId: string,
  limit: number = 50,
  sessionIdFilter?: string
): Promise<PipelineAuditData[]> {
  try {
    // Using 'as any' because table types may not be regenerated yet
    let query = (supabase as any)
      .from('vitalfusion_pipeline_audit')
      .select('*')
      .eq('user_id', userId)
      .order('scan_timestamp', { ascending: false })
      .limit(limit);

    if (sessionIdFilter) {
      query = query.ilike('session_id', `%${sessionIdFilter}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error('[PipelineAudit] Fetch error:', error);
      return [];
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data || []).map((row: any) => ({
      sessionId: row.session_id,
      scanTimestamp: new Date(row.scan_timestamp),
      sqiGlobal: row.sqi_global || 0,
      sqiPerRoi: row.sqi_per_roi || {},
      rawVitals: row.raw_vitals || null,
      rawBloodPressure: row.raw_blood_pressure || null,
      rawRespiratory: row.raw_respiratory || null,
      rawBiomarkers: row.raw_biomarkers || null,
      rawMetabolic: row.raw_metabolic || null,
      rawElectrolytes: row.raw_electrolytes || null,
      rawRenal: row.raw_renal || null,
      rawCognitive: row.raw_cognitive || null,
      rawCircadian: row.raw_circadian || null,
      rawTemperature: row.raw_temperature || null,
      rawInflammation: row.raw_inflammation || null,
      processedVitals: row.processed_vitals || null,
      processedBloodPressure: row.processed_blood_pressure || null,
      processedRespiratory: row.processed_respiratory || null,
      processedBiomarkers: row.processed_biomarkers || null,
      processedMetabolic: row.processed_metabolic || null,
      processedElectrolytes: row.processed_electrolytes || null,
      processedRenal: row.processed_renal || null,
      processedCognitive: row.processed_cognitive || null,
      processedCircadian: row.processed_circadian || null,
      processedTemperature: row.processed_temperature || null,
      processedInflammation: row.processed_inflammation || null,
      vitalsSuppressionReasons: row.vitals_suppression_reason || [],
      bpSuppressionReasons: row.bp_suppression_reason || [],
      rrSuppressionReasons: row.rr_suppression_reason || [],
      biomarkersSuppressionReasons: row.biomarkers_suppression_reason || [],
      metabolicSuppressionReasons: row.metabolic_suppression_reason || [],
      electrolytesSuppressionReasons: row.electrolytes_suppression_reason || [],
      renalSuppressionReasons: row.renal_suppression_reason || [],
      cognitiveSuppressionReasons: row.cognitive_suppression_reason || [],
      circadianSuppressionReasons: row.circadian_suppression_reason || [],
      temperatureSuppressionReasons: row.temperature_suppression_reason || [],
      inflammationSuppressionReasons: row.inflammation_suppression_reason || [],
      governanceRulesApplied: row.governance_rules_applied || [],
      determinismInputHash: row.determinism_input_hash || '',
      determinismOutputHash: row.determinism_output_hash || '',
      processingTimeMs: row.processing_time_ms || 0,
      pipelineVersion: row.pipeline_version || '2.0.0',
    }));
  } catch (err) {
    console.error('[PipelineAudit] Exception fetching:', err);
    return [];
  }
}

// ============================================
// ANALYTICS
// ============================================

export interface SuppressionAnalytics {
  totalScans: number;
  suppressionsByDomain: Record<string, number>;
  mostCommonReasons: { reason: string; count: number }[];
  avgSqiGlobal: number;
  avgProcessingTimeMs: number;
}

export async function getSuppressionAnalytics(
  userId: string,
  days: number = 7
): Promise<SuppressionAnalytics> {
  const audits = await fetchPipelineAudits(userId, 500);
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const filtered = audits.filter(a => a.scanTimestamp >= cutoff);

  if (filtered.length === 0) {
    return {
      totalScans: 0,
      suppressionsByDomain: {},
      mostCommonReasons: [],
      avgSqiGlobal: 0,
      avgProcessingTimeMs: 0,
    };
  }

  const suppressionsByDomain: Record<string, number> = {
    vitals: 0,
    blood_pressure: 0,
    biomarkers: 0,
    metabolic: 0,
    electrolytes: 0,
    renal: 0,
    cognitive: 0,
    circadian: 0,
    temperature: 0,
    inflammation: 0,
  };

  const reasonCounts: Record<string, number> = {};

  for (const audit of filtered) {
    if (audit.vitalsSuppressionReasons.length > 0) suppressionsByDomain.vitals++;
    if (audit.bpSuppressionReasons.length > 0) suppressionsByDomain.blood_pressure++;
    if (audit.biomarkersSuppressionReasons.length > 0) suppressionsByDomain.biomarkers++;
    if (audit.metabolicSuppressionReasons.length > 0) suppressionsByDomain.metabolic++;
    if (audit.electrolytesSuppressionReasons.length > 0) suppressionsByDomain.electrolytes++;
    if (audit.renalSuppressionReasons.length > 0) suppressionsByDomain.renal++;
    if (audit.cognitiveSuppressionReasons.length > 0) suppressionsByDomain.cognitive++;
    if (audit.circadianSuppressionReasons.length > 0) suppressionsByDomain.circadian++;
    if (audit.temperatureSuppressionReasons.length > 0) suppressionsByDomain.temperature++;
    if (audit.inflammationSuppressionReasons.length > 0) suppressionsByDomain.inflammation++;

    const allReasons = [
      ...audit.vitalsSuppressionReasons,
      ...audit.bpSuppressionReasons,
      ...audit.biomarkersSuppressionReasons,
      ...audit.metabolicSuppressionReasons,
      ...audit.electrolytesSuppressionReasons,
      ...audit.renalSuppressionReasons,
      ...audit.cognitiveSuppressionReasons,
      ...audit.circadianSuppressionReasons,
      ...audit.temperatureSuppressionReasons,
      ...audit.inflammationSuppressionReasons,
    ];

    for (const r of allReasons) {
      reasonCounts[r.reason] = (reasonCounts[r.reason] || 0) + 1;
    }
  }

  const mostCommonReasons = Object.entries(reasonCounts)
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const avgSqiGlobal = filtered.reduce((sum, a) => sum + a.sqiGlobal, 0) / filtered.length;
  const avgProcessingTimeMs = filtered.reduce((sum, a) => sum + a.processingTimeMs, 0) / filtered.length;

  return {
    totalScans: filtered.length,
    suppressionsByDomain,
    mostCommonReasons,
    avgSqiGlobal,
    avgProcessingTimeMs,
  };
}

// ============================================
// IN-MEMORY BUFFER ACCESS
// ============================================

export function getAuditBuffer(): PipelineAuditData[] {
  return [...auditBuffer];
}

export function clearAuditBuffer(): void {
  auditBuffer.length = 0;
}
