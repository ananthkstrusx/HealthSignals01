/**
 * Lab Baseline Reconciler
 * Reconciles lab values with calibration anchors
 */

import { supabase } from '@/integrations/supabase/client';
import type { LabValue, CalibrationAnchor } from './types';

// Type alias for backward compatibility
export type LabParameter = string;

export interface LabParameterConfig {
  name: string;
  code: string;
  unit: string;
  category: 'vitals' | 'metabolic' | 'electrolytes' | 'renal';
  referenceRange: { min: number; max: number };
}

export interface ReconciledBaseline {
  parameter: string;
  value: number;
  unit: string;
  source: 'clinical' | 'user_input' | 'device' | 'passive_learning';
  sourceDate: string;
  confidence: number;
}

export const LAB_PARAMETERS: Record<string, LabParameterConfig> = {
  HB: { name: 'Hemoglobin', code: 'hemoglobin', unit: 'g/dL', category: 'metabolic', referenceRange: { min: 12, max: 17 } },
  HBA1C: { name: 'HbA1c', code: 'hba1c', unit: '%', category: 'metabolic', referenceRange: { min: 4, max: 5.6 } },
  GLUCOSE: { name: 'Blood Glucose', code: 'blood_glucose', unit: 'mg/dL', category: 'metabolic', referenceRange: { min: 70, max: 100 } },
  CHOL: { name: 'Total Cholesterol', code: 'total_cholesterol', unit: 'mg/dL', category: 'metabolic', referenceRange: { min: 0, max: 200 } },
  CHOLESTEROL: { name: 'Total Cholesterol', code: 'total_cholesterol', unit: 'mg/dL', category: 'metabolic', referenceRange: { min: 0, max: 200 } },
  HR: { name: 'Heart Rate', code: 'heart_rate', unit: 'bpm', category: 'vitals', referenceRange: { min: 60, max: 100 } },
  BP_SYS: { name: 'Systolic BP', code: 'blood_pressure_systolic', unit: 'mmHg', category: 'vitals', referenceRange: { min: 90, max: 120 } },
  BP_SYSTOLIC: { name: 'Systolic BP', code: 'blood_pressure_systolic', unit: 'mmHg', category: 'vitals', referenceRange: { min: 90, max: 120 } },
  BP_DIA: { name: 'Diastolic BP', code: 'blood_pressure_diastolic', unit: 'mmHg', category: 'vitals', referenceRange: { min: 60, max: 80 } },
  BP_DIASTOLIC: { name: 'Diastolic BP', code: 'blood_pressure_diastolic', unit: 'mmHg', category: 'vitals', referenceRange: { min: 60, max: 80 } },
  NA: { name: 'Sodium', code: 'sodium', unit: 'mEq/L', category: 'electrolytes', referenceRange: { min: 136, max: 145 } },
  K: { name: 'Potassium', code: 'potassium', unit: 'mEq/L', category: 'electrolytes', referenceRange: { min: 3.5, max: 5.0 } },
  CL: { name: 'Chloride', code: 'chloride', unit: 'mEq/L', category: 'electrolytes', referenceRange: { min: 98, max: 106 } },
  CA: { name: 'Calcium', code: 'calcium', unit: 'mg/dL', category: 'electrolytes', referenceRange: { min: 8.5, max: 10.5 } },
  MG: { name: 'Magnesium', code: 'magnesium', unit: 'mg/dL', category: 'electrolytes', referenceRange: { min: 1.7, max: 2.2 } },
  CREATININE: { name: 'Creatinine', code: 'creatinine', unit: 'mg/dL', category: 'renal', referenceRange: { min: 0.7, max: 1.3 } },
  BUN: { name: 'Blood Urea Nitrogen', code: 'blood_urea_nitrogen', unit: 'mg/dL', category: 'renal', referenceRange: { min: 7, max: 20 } },
  EGFR: { name: 'eGFR', code: 'egfr', unit: 'mL/min', category: 'renal', referenceRange: { min: 90, max: 120 } },
  SPO2: { name: 'SpO2', code: 'spo2', unit: '%', category: 'vitals', referenceRange: { min: 95, max: 100 } },
  RR: { name: 'Respiratory Rate', code: 'respiration_rate', unit: 'breaths/min', category: 'vitals', referenceRange: { min: 12, max: 20 } },
  TEMP: { name: 'Temperature', code: 'temperature', unit: '°C', category: 'vitals', referenceRange: { min: 36.1, max: 37.2 } },
};

// Alias for backward compatibility
export const ALL_LAB_PARAMETERS = LAB_PARAMETERS;

export const VALIDATION_RANGES: Record<string, { min: number; max: number }> = {
  hemoglobin: { min: 5, max: 20 },
  hba1c: { min: 3, max: 15 },
  blood_glucose: { min: 30, max: 500 },
  total_cholesterol: { min: 50, max: 400 },
  heart_rate: { min: 30, max: 200 },
  blood_pressure_systolic: { min: 60, max: 250 },
  blood_pressure_diastolic: { min: 40, max: 150 },
  sodium: { min: 120, max: 160 },
  potassium: { min: 2.5, max: 7 },
  chloride: { min: 80, max: 120 },
  calcium: { min: 6, max: 14 },
  magnesium: { min: 1, max: 4 },
  creatinine: { min: 0.3, max: 15 },
  blood_urea_nitrogen: { min: 3, max: 100 },
  egfr: { min: 5, max: 150 },
  spo2: { min: 70, max: 100 },
  respiration_rate: { min: 5, max: 40 },
  temperature: { min: 34, max: 42 },
};

export function validateLabValue(parameter: string, value: number): boolean {
  const range = VALIDATION_RANGES[parameter];
  if (!range) return true;
  return value >= range.min && value <= range.max;
}

export async function reconcileLabBaseline(
  userId: string,
  labValue: LabValue
): Promise<CalibrationAnchor | null> {
  const param = Object.values(LAB_PARAMETERS).find(p => p.code === labValue.parameter);
  if (!param) return null;

  if (!validateLabValue(labValue.parameter, labValue.value)) {
    console.warn(`Lab value out of valid range: ${labValue.parameter} = ${labValue.value}`);
    return null;
  }

  try {
    // Upsert to acuvital_unified_anchors
    const { data, error } = await supabase
      .from('acuvital_unified_anchors')
      .upsert({
        user_id: userId,
        metric_type: labValue.parameter,
        metric_category: param.category,
        anchor_value: labValue.value,
        anchor_unit: labValue.unit || param.unit,
        source_type: labValue.source === 'manual' ? 'user_input' : 'clinical',
        source_table: 'lab_upload',
        source_date: labValue.collectionDate,
        is_active: true,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id,metric_type',
      })
      .select()
      .single();

    if (error) throw error;

    // Dispatch calibration update event
    window.dispatchEvent(new CustomEvent('acuvital-calibration-updated', {
      detail: { userId, metricType: labValue.parameter }
    }));

    return {
      metricType: labValue.parameter,
      anchorValue: labValue.value,
      anchorUnit: param.unit,
      sourceType: labValue.source === 'manual' ? 'user_input' : 'clinical',
      sourceDate: labValue.collectionDate,
    };
  } catch (error) {
    console.error('Failed to reconcile lab baseline:', error);
    return null;
  }
}

export async function batchReconcileLabBaselines(
  userId: string,
  labValues: LabValue[]
): Promise<CalibrationAnchor[]> {
  const results: CalibrationAnchor[] = [];
  
  for (const labValue of labValues) {
    const anchor = await reconcileLabBaseline(userId, labValue);
    if (anchor) {
      results.push(anchor);
    }
  }

  return results;
}

// Alias for backward compatibility
export const reconcileLabBaselines = batchReconcileLabBaselines;

export async function loadClinicalLabBaselines(userId: string): Promise<ReconciledBaseline[]> {
  try {
    const { data, error } = await supabase
      .from('acuvital_unified_anchors')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true);

    if (error) throw error;

    return (data || []).map(row => ({
      parameter: row.metric_type,
      value: row.anchor_value,
      unit: row.anchor_unit,
      source: row.source_type as ReconciledBaseline['source'],
      sourceDate: row.source_date,
      confidence: 0.85,
    }));
  } catch (error) {
    console.error('Failed to load clinical lab baselines:', error);
    return [];
  }
}

export async function setManualLabBaseline(
  userId: string,
  parameter: string,
  value: number,
  unit: string
): Promise<boolean> {
  const labValue: LabValue = {
    parameter,
    value,
    unit,
    collectionDate: new Date().toISOString().split('T')[0],
    source: 'manual',
  };

  const result = await reconcileLabBaseline(userId, labValue);
  return result !== null;
}
