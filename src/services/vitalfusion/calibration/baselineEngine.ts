/**
 * Baseline Engine
 * Manages baseline calculations and updates
 */

import { supabase } from '@/integrations/supabase/client';
import { CalibrationAnchor } from './types';

export interface BaselineData {
  metricType: string;
  baselineValue: number;
  baselineSource: 'anchor' | 'population' | 'calculated';
  confidence: number;
  lastUpdated: string;
}

// Population baselines (WHO/NHANES reference ranges)
const POPULATION_BASELINES: Record<string, { value: number; range: { min: number; max: number } }> = {
  heart_rate: { value: 72, range: { min: 60, max: 100 } },
  blood_pressure_systolic: { value: 120, range: { min: 90, max: 140 } },
  blood_pressure_diastolic: { value: 80, range: { min: 60, max: 90 } },
  respiration_rate: { value: 16, range: { min: 12, max: 20 } },
  spo2: { value: 98, range: { min: 95, max: 100 } },
  hemoglobin: { value: 14, range: { min: 12, max: 17 } },
  hba1c: { value: 5.4, range: { min: 4, max: 5.6 } },
  blood_glucose: { value: 90, range: { min: 70, max: 100 } },
  total_cholesterol: { value: 180, range: { min: 0, max: 200 } },
  sodium: { value: 140, range: { min: 136, max: 145 } },
  potassium: { value: 4.2, range: { min: 3.5, max: 5.0 } },
  creatinine: { value: 1.0, range: { min: 0.7, max: 1.3 } },
  egfr: { value: 100, range: { min: 90, max: 120 } },
};

export async function getBaseline(
  userId: string,
  metricType: string
): Promise<BaselineData> {
  try {
    // Try to get user's anchor first
    const { data: anchor } = await supabase
      .from('acuvital_unified_anchors')
      .select('anchor_value, source_date')
      .eq('user_id', userId)
      .eq('metric_type', metricType)
      .eq('is_active', true)
      .order('source_date', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (anchor) {
      return {
        metricType,
        baselineValue: anchor.anchor_value,
        baselineSource: 'anchor',
        confidence: 0.9,
        lastUpdated: anchor.source_date,
      };
    }

    // Fall back to population baseline
    const pop = POPULATION_BASELINES[metricType];
    if (pop) {
      return {
        metricType,
        baselineValue: pop.value,
        baselineSource: 'population',
        confidence: 0.5,
        lastUpdated: new Date().toISOString(),
      };
    }

    // Default fallback
    return {
      metricType,
      baselineValue: 0,
      baselineSource: 'population',
      confidence: 0.3,
      lastUpdated: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Failed to get baseline:', error);
    return {
      metricType,
      baselineValue: POPULATION_BASELINES[metricType]?.value || 0,
      baselineSource: 'population',
      confidence: 0.3,
      lastUpdated: new Date().toISOString(),
    };
  }
}

export async function getAllBaselines(
  userId: string,
  metricTypes: string[]
): Promise<Map<string, BaselineData>> {
  const baselines = new Map<string, BaselineData>();
  
  for (const metricType of metricTypes) {
    const baseline = await getBaseline(userId, metricType);
    baselines.set(metricType, baseline);
  }

  return baselines;
}

export async function updateBaseline(
  userId: string,
  metricType: string,
  value: number,
  source: 'scan' | 'lab' | 'device'
): Promise<boolean> {
  try {
    const sourceType = source === 'lab' ? 'clinical' : source === 'device' ? 'device' : 'passive_learning';
    
    await supabase
      .from('acuvital_unified_anchors')
      .upsert({
        user_id: userId,
        metric_type: metricType,
        metric_category: getCategoryForMetric(metricType),
        anchor_value: value,
        anchor_unit: getUnitForMetric(metricType),
        source_type: sourceType,
        source_table: source === 'scan' ? 'acuvital_scans' : 'calibration',
        source_date: new Date().toISOString().split('T')[0],
        is_active: true,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id,metric_type',
      });

    return true;
  } catch (error) {
    console.error('Failed to update baseline:', error);
    return false;
  }
}

function getCategoryForMetric(metricType: string): string {
  if (['heart_rate', 'blood_pressure_systolic', 'blood_pressure_diastolic', 'respiration_rate', 'spo2', 'temperature'].includes(metricType)) {
    return 'vitals';
  }
  if (['hemoglobin', 'hba1c', 'blood_glucose', 'total_cholesterol'].includes(metricType)) {
    return 'metabolic';
  }
  if (['sodium', 'potassium', 'chloride', 'calcium', 'magnesium'].includes(metricType)) {
    return 'electrolytes';
  }
  if (['creatinine', 'blood_urea_nitrogen', 'egfr'].includes(metricType)) {
    return 'renal';
  }
  return 'other';
}

function getUnitForMetric(metricType: string): string {
  const units: Record<string, string> = {
    heart_rate: 'bpm',
    blood_pressure_systolic: 'mmHg',
    blood_pressure_diastolic: 'mmHg',
    respiration_rate: 'breaths/min',
    spo2: '%',
    hemoglobin: 'g/dL',
    hba1c: '%',
    blood_glucose: 'mg/dL',
    total_cholesterol: 'mg/dL',
    sodium: 'mEq/L',
    potassium: 'mEq/L',
    creatinine: 'mg/dL',
    egfr: 'mL/min',
  };
  return units[metricType] || '';
}

export function getPopulationBaseline(metricType: string): number {
  return POPULATION_BASELINES[metricType]?.value || 0;
}

// Compatibility functions for useCalibration hook
export async function storeBaselineScan(
  userId: string,
  parameter: string,
  value: number,
  qualityAssessment: { signalQuality: number; temporalStability: number },
  deviceSignature: string
): Promise<void> {
  console.log(`Storing baseline scan for ${userId}: ${parameter}=${value}`);
  await updateBaseline(userId, parameter, value, 'scan');
}

export async function updateProfileBaseline(
  userId: string,
  parameter: string
): Promise<void> {
  // Profile baseline is updated automatically in updateBaseline
  console.log(`Profile baseline updated for ${userId}: ${parameter}`);
}
