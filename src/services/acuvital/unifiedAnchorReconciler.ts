/**
 * Unified Anchor Reconciler Service
 * 
 * Consolidates calibration data from multiple sources into a single source of truth.
 * Priority order: Clinical Lab Baseline > User Calibration > Lab Results > Health Prescreening > Vital Signs
 */

import { supabase } from '@/integrations/supabase/client';
import type { RiskBandLevel, RiskBandDefinition } from '@/config/acuvitalRiskBands.config';
import {
  HEART_RATE_RISK_BANDS,
  SYSTOLIC_BP_RISK_BANDS,
  DIASTOLIC_BP_RISK_BANDS,
  HEMOGLOBIN_RISK_BANDS,
  HBA1C_RISK_BANDS,
  SPO2_RISK_BANDS,
  GLUCOSE_RISK_BANDS,
  CHOLESTEROL_RISK_BANDS,
} from '@/config/acuvitalRiskBands.config';

// ============================================================================
// TYPES
// ============================================================================

export interface UnifiedAnchor {
  id?: string;
  userId: string;
  metricType: string;
  metricCategory: 'vital' | 'metabolic' | 'electrolyte' | 'renal' | 'composite';
  anchorValue: number;
  anchorUnit: string;
  sourceType: 'diagnostic' | 'clinical' | 'prescreening' | 'user_calibration' | 'scan';
  sourceTable: string;
  sourceRecordId?: string;
  sourceDate: Date;
  riskBand: RiskBandLevel;
  valueRange: string;
  isActive: boolean;
  lastReconciledAt: Date;
}

interface SourceRecord {
  value: number;
  unit: string;
  sourceType: UnifiedAnchor['sourceType'];
  sourceTable: string;
  sourceRecordId?: string;
  sourceDate: Date;
  priority: number;
}

// ============================================================================
// METRIC CONFIGURATION
// ============================================================================

export const METRIC_CONFIG: Record<string, {
  category: UnifiedAnchor['metricCategory'];
  unit: string;
  minValid: number;
  maxValid: number;
}> = {
  // Vitals
  heart_rate: { category: 'vital', unit: 'bpm', minValid: 30, maxValid: 220 },
  blood_pressure_systolic: { category: 'vital', unit: 'mmHg', minValid: 60, maxValid: 250 },
  blood_pressure_diastolic: { category: 'vital', unit: 'mmHg', minValid: 30, maxValid: 150 },
  spo2: { category: 'vital', unit: '%', minValid: 70, maxValid: 100 },
  respiratory_rate: { category: 'vital', unit: 'breaths/min', minValid: 6, maxValid: 40 },
  temperature: { category: 'vital', unit: '°C', minValid: 34, maxValid: 42 },
  
  // Metabolic
  hemoglobin: { category: 'metabolic', unit: 'g/dL', minValid: 4, maxValid: 22 },
  hba1c: { category: 'metabolic', unit: '%', minValid: 3, maxValid: 15 },
  glucose: { category: 'metabolic', unit: 'mg/dL', minValid: 30, maxValid: 600 },
  cholesterol_total: { category: 'metabolic', unit: 'mg/dL', minValid: 50, maxValid: 400 },
  ldl: { category: 'metabolic', unit: 'mg/dL', minValid: 20, maxValid: 300 },
  hdl: { category: 'metabolic', unit: 'mg/dL', minValid: 10, maxValid: 120 },
  triglycerides: { category: 'metabolic', unit: 'mg/dL', minValid: 20, maxValid: 1000 },
  
  // Electrolytes
  sodium: { category: 'electrolyte', unit: 'mEq/L', minValid: 110, maxValid: 170 },
  potassium: { category: 'electrolyte', unit: 'mEq/L', minValid: 2, maxValid: 8 },
  chloride: { category: 'electrolyte', unit: 'mEq/L', minValid: 80, maxValid: 120 },
  calcium: { category: 'electrolyte', unit: 'mg/dL', minValid: 5, maxValid: 15 },
  magnesium: { category: 'electrolyte', unit: 'mg/dL', minValid: 1, maxValid: 4 },
  
  // Renal
  creatinine: { category: 'renal', unit: 'mg/dL', minValid: 0.3, maxValid: 15 },
  bun: { category: 'renal', unit: 'mg/dL', minValid: 3, maxValid: 100 },
  egfr: { category: 'renal', unit: 'mL/min/1.73m²', minValid: 5, maxValid: 150 },
};

// ============================================================================
// SOURCE PRIORITY (lower = higher priority)
// ============================================================================

const SOURCE_PRIORITY: Record<string, number> = {
  clinical_lab_baseline: 1,
  acuvital_calibrations: 2,
  laboratory_results: 3,
  blood_work: 4,
  health_prescreening: 5,
  vital_signs: 6,
  nurse_vital_readings: 7,
  acuvital_outputs: 8,
};

// ============================================================================
// RISK BAND LOOKUP TABLES
// ============================================================================

const METRIC_RISK_BANDS: Record<string, RiskBandDefinition[]> = {
  heart_rate: HEART_RATE_RISK_BANDS,
  blood_pressure_systolic: SYSTOLIC_BP_RISK_BANDS,
  blood_pressure_diastolic: DIASTOLIC_BP_RISK_BANDS,
  hemoglobin: HEMOGLOBIN_RISK_BANDS,
  hba1c: HBA1C_RISK_BANDS,
  spo2: SPO2_RISK_BANDS,
  glucose: GLUCOSE_RISK_BANDS,
  cholesterol_total: CHOLESTEROL_RISK_BANDS,
};

// ============================================================================
// VALUE EXTRACTION FROM SOURCES
// ============================================================================

/**
 * Extract metrics from clinical_lab_baseline table
 */
async function extractFromClinicalLabBaseline(userId: string): Promise<Map<string, SourceRecord>> {
  const results = new Map<string, SourceRecord>();
  
  try {
    const { data, error } = await supabase
      .from('clinical_lab_baseline')
      .select('*')
      .eq('user_id', userId)
      .order('test_date', { ascending: false })
      .limit(1)
      .maybeSingle();
    
    if (error || !data) return results;
    
    const testDate = new Date(data.test_date || data.created_at);
    
    // Map fields to metrics
    const fieldMappings: Record<string, string> = {
      hemoglobin: 'hemoglobin',
      hba1c: 'hba1c',
      fasting_glucose: 'glucose',
      total_cholesterol: 'cholesterol_total',
      ldl_cholesterol: 'ldl',
      hdl_cholesterol: 'hdl',
      triglycerides: 'triglycerides',
      sodium: 'sodium',
      potassium: 'potassium',
      chloride: 'chloride',
      calcium: 'calcium',
      creatinine: 'creatinine',
      blood_urea_nitrogen: 'bun',
      egfr: 'egfr',
    };
    
    for (const [field, metric] of Object.entries(fieldMappings)) {
      const value = (data as any)[field];
      if (value !== null && value !== undefined && !isNaN(Number(value))) {
        const config = METRIC_CONFIG[metric];
        if (config && Number(value) >= config.minValid && Number(value) <= config.maxValid) {
          results.set(metric, {
            value: Number(value),
            unit: config.unit,
            sourceType: 'clinical',
            sourceTable: 'clinical_lab_baseline',
            sourceRecordId: data.id,
            sourceDate: testDate,
            priority: SOURCE_PRIORITY.clinical_lab_baseline,
          });
        }
      }
    }
  } catch (err) {
    console.warn('[UnifiedAnchor] Error extracting from clinical_lab_baseline:', err);
  }
  
  return results;
}

/**
 * Extract metrics from acuvital_calibrations table
 */
async function extractFromAcuVitalCalibrations(userId: string): Promise<Map<string, SourceRecord>> {
  const results = new Map<string, SourceRecord>();
  
  try {
    const { data, error } = await supabase
      .from('acuvital_calibrations')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (error || !data) return results;
    
    // Group by metric_type, take most recent
    const latestByMetric = new Map<string, typeof data[0]>();
    for (const record of data) {
      if (!latestByMetric.has(record.metric_type)) {
        latestByMetric.set(record.metric_type, record);
      }
    }
    
    for (const [metricType, record] of latestByMetric) {
      const value = record.reference_value;
      if (value !== null && value !== undefined) {
        const config = METRIC_CONFIG[metricType];
        if (config && Number(value) >= config.minValid && Number(value) <= config.maxValid) {
          results.set(metricType, {
            value: Number(value),
            unit: config.unit,
            sourceType: 'user_calibration',
            sourceTable: 'acuvital_calibrations',
            sourceRecordId: record.id,
            sourceDate: new Date(record.created_at || Date.now()),
            priority: SOURCE_PRIORITY.acuvital_calibrations,
          });
        }
      }
    }
  } catch (err) {
    console.warn('[UnifiedAnchor] Error extracting from acuvital_calibrations:', err);
  }
  
  return results;
}

/**
 * Extract metrics from health_prescreening table
 */
async function extractFromHealthPrescreening(userId: string): Promise<Map<string, SourceRecord>> {
  const results = new Map<string, SourceRecord>();
  
  try {
    const { data, error } = await supabase
      .from('health_prescreening')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    
    if (error || !data) return results;
    
    const prescreeningDate = new Date(data.created_at);
    
    // Extract vitals from prescreening
    const vitalMappings: Record<string, string> = {
      measured_heart_rate: 'heart_rate',
      heart_rate: 'heart_rate',
      measured_systolic_bp: 'blood_pressure_systolic',
      blood_pressure_systolic: 'blood_pressure_systolic',
      measured_diastolic_bp: 'blood_pressure_diastolic',
      blood_pressure_diastolic: 'blood_pressure_diastolic',
      measured_temperature: 'temperature',
      temperature: 'temperature',
      measured_respiratory_rate: 'respiratory_rate',
      respiratory_rate: 'respiratory_rate',
      measured_spo2: 'spo2',
      o2_saturation: 'spo2',
    };
    
    // Extract metabolic from prescreening (if available)
    const metabolicMappings: Record<string, string> = {
      hb: 'hemoglobin',
      hemoglobin: 'hemoglobin',
    };
    
    for (const [field, metric] of Object.entries(vitalMappings)) {
      const value = (data as any)[field];
      if (value !== null && value !== undefined && !isNaN(Number(value))) {
        const config = METRIC_CONFIG[metric];
        if (config && Number(value) >= config.minValid && Number(value) <= config.maxValid) {
          results.set(metric, {
            value: Number(value),
            unit: config.unit,
            sourceType: 'prescreening',
            sourceTable: 'health_prescreening',
            sourceRecordId: data.id,
            sourceDate: prescreeningDate,
            priority: SOURCE_PRIORITY.health_prescreening,
          });
        }
      }
    }
    
    // Extract metabolic values (hemoglobin)
    for (const [field, metric] of Object.entries(metabolicMappings)) {
      const value = (data as any)[field];
      if (value !== null && value !== undefined && !isNaN(Number(value))) {
        const config = METRIC_CONFIG[metric];
        if (config && Number(value) >= config.minValid && Number(value) <= config.maxValid) {
          results.set(metric, {
            value: Number(value),
            unit: config.unit,
            sourceType: 'prescreening',
            sourceTable: 'health_prescreening',
            sourceRecordId: data.id,
            sourceDate: prescreeningDate,
            priority: SOURCE_PRIORITY.health_prescreening,
          });
        }
      }
    }
  } catch (err) {
    console.warn('[UnifiedAnchor] Error extracting from health_prescreening:', err);
  }
  
  return results;
}

/**
 * Extract metrics from vital_signs table
 */
async function extractFromVitalSigns(userId: string): Promise<Map<string, SourceRecord>> {
  const results = new Map<string, SourceRecord>();
  
  try {
    const { data, error } = await supabase
      .from('vital_signs')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .limit(1)
      .maybeSingle();
    
    if (error || !data) return results;
    
    const vitalDate = new Date(data.date || data.created_at);
    
    const vitalMappings: Record<string, string> = {
      heart_rate: 'heart_rate',
      blood_pressure_systolic: 'blood_pressure_systolic',
      blood_pressure_diastolic: 'blood_pressure_diastolic',
      oxygen_saturation: 'spo2',
      respiratory_rate: 'respiratory_rate',
      temperature: 'temperature',
    };
    
    for (const [field, metric] of Object.entries(vitalMappings)) {
      const value = (data as any)[field];
      if (value !== null && value !== undefined && !isNaN(Number(value))) {
        const config = METRIC_CONFIG[metric];
        if (config && Number(value) >= config.minValid && Number(value) <= config.maxValid) {
          results.set(metric, {
            value: Number(value),
            unit: config.unit,
            sourceType: 'clinical',
            sourceTable: 'vital_signs',
            sourceRecordId: data.id,
            sourceDate: vitalDate,
            priority: SOURCE_PRIORITY.vital_signs,
          });
        }
      }
    }
  } catch (err) {
    console.warn('[UnifiedAnchor] Error extracting from vital_signs:', err);
  }
  
  return results;
}

/**
 * Extract metrics from blood_work table
 */
async function extractFromBloodWork(userId: string): Promise<Map<string, SourceRecord>> {
  const results = new Map<string, SourceRecord>();
  
  try {
    const { data, error } = await supabase
      .from('blood_work')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .limit(1)
      .maybeSingle();
    
    if (error || !data) return results;
    
    const testDate = new Date(data.date || data.created_at);
    
    const fieldMappings: Record<string, string> = {
      // hemoglobin not present in blood_work table, using available fields
      a1c: 'hba1c',
      glucose_level: 'glucose',
      total_cholesterol: 'cholesterol_total',
      ldl: 'ldl',
      hdl: 'hdl',
      triglycerides: 'triglycerides',
    };
    
    for (const [field, metric] of Object.entries(fieldMappings)) {
      const value = (data as any)[field];
      if (value !== null && value !== undefined && !isNaN(Number(value))) {
        const config = METRIC_CONFIG[metric];
        if (config && Number(value) >= config.minValid && Number(value) <= config.maxValid) {
          results.set(metric, {
            value: Number(value),
            unit: config.unit,
            sourceType: 'diagnostic',
            sourceTable: 'blood_work',
            sourceRecordId: data.id,
            sourceDate: testDate,
            priority: SOURCE_PRIORITY.blood_work,
          });
        }
      }
    }
  } catch (err) {
    console.warn('[UnifiedAnchor] Error extracting from blood_work:', err);
  }
  
  return results;
}

// ============================================================================
// RISK BAND CALCULATION
// ============================================================================

function findRiskBand(value: number, bands: RiskBandDefinition[]): RiskBandDefinition | null {
  for (const band of bands) {
    if (value >= band.range.min && value <= band.range.max) {
      return band;
    }
  }
  return null;
}

function calculateRiskBandForMetric(metricType: string, value: number): { riskBand: RiskBandLevel; valueRange: string } {
  const bands = METRIC_RISK_BANDS[metricType];
  
  if (!bands) {
    // For metrics without defined bands, use generic classification
    return {
      riskBand: 'Low',
      valueRange: `~${value.toFixed(1)}`,
    };
  }
  
  const band = findRiskBand(value, bands);
  
  if (!band) {
    // Out of range - try to find closest band
    const allBands = bands.sort((a, b) => a.range.min - b.range.min);
    if (value < allBands[0].range.min) {
      return { riskBand: 'High', valueRange: `<${allBands[0].range.min}` };
    }
    const lastBand = allBands[allBands.length - 1];
    return { riskBand: 'High', valueRange: `>${lastBand.range.max}` };
  }
  
  const config = METRIC_CONFIG[metricType];
  const unit = config?.unit || '';
  
  return {
    riskBand: band.level,
    valueRange: `${band.range.min}-${band.range.max} ${unit}`.trim(),
  };
}

// ============================================================================
// MAIN RECONCILIATION FUNCTION
// ============================================================================

/**
 * Reconcile all calibration sources and compute unified anchors
 */
export async function reconcileUnifiedAnchors(userId: string): Promise<UnifiedAnchor[]> {
  console.log('[UnifiedAnchor] Starting reconciliation for user:', userId);
  
  // Collect from all sources in parallel
  const [
    clinicalLabData,
    calibrationData,
    prescreeningData,
    vitalSignsData,
    bloodWorkData,
  ] = await Promise.all([
    extractFromClinicalLabBaseline(userId),
    extractFromAcuVitalCalibrations(userId),
    extractFromHealthPrescreening(userId),
    extractFromVitalSigns(userId),
    extractFromBloodWork(userId),
  ]);
  
  // Merge all sources, keeping highest priority (lowest number) per metric
  const mergedRecords = new Map<string, SourceRecord>();
  
  const allSources = [
    clinicalLabData,
    calibrationData,
    bloodWorkData,
    prescreeningData,
    vitalSignsData,
  ];
  
  for (const sourceMap of allSources) {
    for (const [metric, record] of sourceMap) {
      const existing = mergedRecords.get(metric);
      
      // Take if: (1) no existing, (2) higher priority, (3) same priority but newer
      if (!existing || 
          record.priority < existing.priority || 
          (record.priority === existing.priority && record.sourceDate > existing.sourceDate)) {
        mergedRecords.set(metric, record);
      }
    }
  }
  
  // Convert to UnifiedAnchors and compute risk bands
  const anchors: UnifiedAnchor[] = [];
  
  for (const [metricType, record] of mergedRecords) {
    const config = METRIC_CONFIG[metricType];
    if (!config) continue;
    
    const { riskBand, valueRange } = calculateRiskBandForMetric(metricType, record.value);
    
    anchors.push({
      userId,
      metricType,
      metricCategory: config.category,
      anchorValue: record.value,
      anchorUnit: record.unit,
      sourceType: record.sourceType,
      sourceTable: record.sourceTable,
      sourceRecordId: record.sourceRecordId,
      sourceDate: record.sourceDate,
      riskBand,
      valueRange,
      isActive: true,
      lastReconciledAt: new Date(),
    });
  }
  
  // Upsert to database
  await upsertAnchors(userId, anchors);
  
  console.log('[UnifiedAnchor] Reconciled', anchors.length, 'anchors');
  return anchors;
}

/**
 * Upsert anchors to database
 */
async function upsertAnchors(userId: string, anchors: UnifiedAnchor[]): Promise<void> {
  if (anchors.length === 0) return;
  
  try {
    for (const anchor of anchors) {
      const { error } = await supabase
        .from('acuvital_unified_anchors')
        .upsert({
          user_id: anchor.userId,
          metric_type: anchor.metricType,
          metric_category: anchor.metricCategory,
          anchor_value: anchor.anchorValue,
          anchor_unit: anchor.anchorUnit,
          source_type: anchor.sourceType,
          source_table: anchor.sourceTable,
          source_record_id: anchor.sourceRecordId,
          source_date: anchor.sourceDate.toISOString(),
          risk_band: anchor.riskBand,
          value_range: anchor.valueRange,
          is_active: anchor.isActive,
          last_reconciled_at: anchor.lastReconciledAt.toISOString(),
        }, {
          onConflict: 'user_id,metric_type',
        });
      
      if (error) {
        console.warn('[UnifiedAnchor] Upsert error for', anchor.metricType, ':', error);
      }
    }
  } catch (err) {
    console.error('[UnifiedAnchor] Failed to upsert anchors:', err);
  }
}

/**
 * Fetch existing unified anchors from database
 */
export async function fetchUnifiedAnchors(userId: string): Promise<UnifiedAnchor[]> {
  try {
    const { data, error } = await supabase
      .from('acuvital_unified_anchors')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true);
    
    if (error) {
      console.warn('[UnifiedAnchor] Fetch error:', error);
      return [];
    }
    
    return (data || []).map(row => ({
      id: row.id,
      userId: row.user_id,
      metricType: row.metric_type,
      metricCategory: row.metric_category as UnifiedAnchor['metricCategory'],
      anchorValue: Number(row.anchor_value),
      anchorUnit: row.anchor_unit,
      sourceType: row.source_type as UnifiedAnchor['sourceType'],
      sourceTable: row.source_table,
      sourceRecordId: row.source_record_id || undefined,
      sourceDate: new Date(row.source_date),
      riskBand: row.risk_band as RiskBandLevel,
      valueRange: row.value_range || '',
      isActive: row.is_active ?? true,
      lastReconciledAt: new Date(row.last_reconciled_at || Date.now()),
    }));
  } catch (err) {
    console.error('[UnifiedAnchor] Failed to fetch anchors:', err);
    return [];
  }
}

/**
 * Check if reconciliation is needed (stale > 24h)
 */
export function isReconciliationNeeded(anchors: UnifiedAnchor[]): boolean {
  if (anchors.length === 0) return true;
  
  const now = Date.now();
  const STALE_THRESHOLD_MS = 24 * 60 * 60 * 1000; // 24 hours
  
  const oldestReconcile = Math.min(...anchors.map(a => a.lastReconciledAt.getTime()));
  return (now - oldestReconcile) > STALE_THRESHOLD_MS;
}

/**
 * Get anchor for specific metric
 */
export function getAnchorForMetric(anchors: UnifiedAnchor[], metricType: string): UnifiedAnchor | null {
  return anchors.find(a => a.metricType === metricType) || null;
}

/**
 * Format source type for display
 */
export function formatSourceType(sourceType: UnifiedAnchor['sourceType']): string {
  const labels: Record<UnifiedAnchor['sourceType'], string> = {
    diagnostic: 'Lab Test',
    clinical: 'Clinical Record',
    prescreening: 'Health Screening',
    user_calibration: 'User Calibration',
    scan: 'AcuVital Scan',
  };
  return labels[sourceType] || sourceType;
}

/**
 * Format source date for display
 */
export function formatSourceDate(date: Date): string {
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
