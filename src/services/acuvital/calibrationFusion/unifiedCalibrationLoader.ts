/**
 * Unified Calibration Loader
 * Loads calibration anchors from acuvital_unified_anchors
 */

import { supabase } from '@/integrations/supabase/client';
import type { CalibrationAnchor } from './types';

// Population defaults for uncalibrated users (WHO/NHANES reference)
export const POPULATION_DEFAULTS = {
  vitals: {
    hrRestingBaseline: 72,
    systolicBaseline: 120,
    diastolicBaseline: 80,
    respirationRateBaseline: 16,
    spo2Baseline: 98,
    temperatureBaseline: 36.6,
  },
  metabolic: {
    hemoglobinBaseline: 14,
    hba1cBaseline: 5.4,
    glucoseBaseline: 90,
    cholesterolBaseline: 180,
  },
  electrolytes: {
    sodiumBaseline: 140,
    potassiumBaseline: 4.2,
  },
  renal: {
    creatinineBaseline: 1.0,
    egfrBaseline: 100,
  },
};

export interface UnifiedCalibration {
  userId: string;
  anchors: CalibrationAnchor[];
  isCalibrated: boolean;
  calibrationDepth: number;
  hasPersonalCalibration: boolean;
  hasLabCalibration: boolean;
  categories: {
    vitals: CalibrationAnchor[];
    metabolic: CalibrationAnchor[];
    electrolytes: CalibrationAnchor[];
    renal: CalibrationAnchor[];
  };
  vitals: {
    hrRestingBaseline: number;
    systolicBaseline: number;
    diastolicBaseline: number;
    respirationRateBaseline: number;
    spo2Baseline: number;
  };
  hrBaseline?: number;
  bpBaseline?: { systolic: number; diastolic: number };
  // Additional properties for pipeline compatibility
  source?: string;
  calibrationConfidence?: number;
  calibrationSource?: string;
  baselines?: {
    hr?: number;
    systolic?: number;
    diastolic?: number;
    spo2?: number;
    hba1c?: number;
    cholesterol?: number;
    glucose?: number;
    hrBaseline?: number;
    sysBaseline?: number;
    diaBaseline?: number;
    spo2Baseline?: number;
    rrBaseline?: number;
    hrvBaseline?: number;
    stressBaseline?: number;
  };
}

// Type alias for backward compatibility
export type UnifiedUserCalibration = UnifiedCalibration;

export async function loadUnifiedCalibration(userId: string): Promise<UnifiedCalibration> {
  try {
    const { data: anchors, error } = await supabase
      .from('acuvital_unified_anchors')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('source_date', { ascending: false });

    if (error) throw error;

    const mappedAnchors: CalibrationAnchor[] = (anchors || []).map(a => ({
      metricType: a.metric_type,
      anchorValue: a.anchor_value,
      anchorUnit: a.anchor_unit,
      sourceType: a.source_type as CalibrationAnchor['sourceType'],
      sourceDate: a.source_date,
      riskBand: a.risk_band || undefined,
      valueRange: a.value_range || undefined,
    }));

    // Categorize anchors
    const categories = {
      vitals: mappedAnchors.filter(a => 
        ['heart_rate', 'blood_pressure_systolic', 'blood_pressure_diastolic', 'respiration_rate', 'spo2', 'temperature'].includes(a.metricType)
      ),
      metabolic: mappedAnchors.filter(a => 
        ['hemoglobin', 'hba1c', 'blood_glucose', 'total_cholesterol', 'hdl_cholesterol', 'ldl_cholesterol', 'triglycerides'].includes(a.metricType)
      ),
      electrolytes: mappedAnchors.filter(a => 
        ['sodium', 'potassium', 'chloride', 'calcium', 'magnesium'].includes(a.metricType)
      ),
      renal: mappedAnchors.filter(a => 
        ['creatinine', 'blood_urea_nitrogen', 'egfr'].includes(a.metricType)
      ),
    };

    // Check for calibration sources
    const hasLabCalibration = mappedAnchors.some(a => a.sourceType === 'clinical');
    const hasPersonalCalibration = mappedAnchors.length > 0;

    // Extract HR baseline
    const hrAnchor = mappedAnchors.find(a => a.metricType === 'heart_rate');
    const sysAnchor = mappedAnchors.find(a => a.metricType === 'blood_pressure_systolic');
    const diaAnchor = mappedAnchors.find(a => a.metricType === 'blood_pressure_diastolic');
    const rrAnchor = mappedAnchors.find(a => a.metricType === 'respiration_rate');
    const spo2Anchor = mappedAnchors.find(a => a.metricType === 'spo2');

    // Build vitals object with fallbacks to population defaults
    const vitals = {
      hrRestingBaseline: hrAnchor?.anchorValue || POPULATION_DEFAULTS.vitals.hrRestingBaseline,
      systolicBaseline: sysAnchor?.anchorValue || POPULATION_DEFAULTS.vitals.systolicBaseline,
      diastolicBaseline: diaAnchor?.anchorValue || POPULATION_DEFAULTS.vitals.diastolicBaseline,
      respirationRateBaseline: rrAnchor?.anchorValue || POPULATION_DEFAULTS.vitals.respirationRateBaseline,
      spo2Baseline: spo2Anchor?.anchorValue || POPULATION_DEFAULTS.vitals.spo2Baseline,
    };

    // Find metabolic anchors
    const hba1cAnchor = mappedAnchors.find(a => a.metricType === 'hba1c');
    const glucoseAnchor = mappedAnchors.find(a => a.metricType === 'blood_glucose');
    const cholesterolAnchor = mappedAnchors.find(a => a.metricType === 'total_cholesterol');

    return {
      userId,
      anchors: mappedAnchors,
      isCalibrated: mappedAnchors.length >= 5,
      calibrationDepth: Math.min(mappedAnchors.length / 10, 1),
      hasPersonalCalibration,
      hasLabCalibration,
      categories,
      vitals,
      hrBaseline: hrAnchor?.anchorValue,
      bpBaseline: sysAnchor && diaAnchor ? {
        systolic: sysAnchor.anchorValue,
        diastolic: diaAnchor.anchorValue,
      } : undefined,
      source: hasLabCalibration ? 'clinical' : hasPersonalCalibration ? 'user_input' : 'population',
      calibrationConfidence: hasLabCalibration ? 0.9 : hasPersonalCalibration ? 0.7 : 0.5,
      calibrationSource: hasLabCalibration ? 'lab' : hasPersonalCalibration ? 'personal' : 'population',
      baselines: {
        hr: hrAnchor?.anchorValue || POPULATION_DEFAULTS.vitals.hrRestingBaseline,
        systolic: sysAnchor?.anchorValue || POPULATION_DEFAULTS.vitals.systolicBaseline,
        diastolic: diaAnchor?.anchorValue || POPULATION_DEFAULTS.vitals.diastolicBaseline,
        spo2: spo2Anchor?.anchorValue || POPULATION_DEFAULTS.vitals.spo2Baseline,
        hba1c: hba1cAnchor?.anchorValue || POPULATION_DEFAULTS.metabolic.hba1cBaseline,
        cholesterol: cholesterolAnchor?.anchorValue || POPULATION_DEFAULTS.metabolic.cholesterolBaseline,
        glucose: glucoseAnchor?.anchorValue || POPULATION_DEFAULTS.metabolic.glucoseBaseline,
        hrBaseline: hrAnchor?.anchorValue,
        sysBaseline: sysAnchor?.anchorValue,
        diaBaseline: diaAnchor?.anchorValue,
        spo2Baseline: spo2Anchor?.anchorValue,
        rrBaseline: rrAnchor?.anchorValue,
      },
    };
  } catch (error) {
    console.error('Failed to load unified calibration:', error);
    return {
      userId,
      anchors: [],
      isCalibrated: false,
      calibrationDepth: 0,
      hasPersonalCalibration: false,
      hasLabCalibration: false,
      categories: { vitals: [], metabolic: [], electrolytes: [], renal: [] },
      vitals: POPULATION_DEFAULTS.vitals,
      source: 'population',
      calibrationConfidence: 0.5,
      calibrationSource: 'population',
      baselines: {
        hr: POPULATION_DEFAULTS.vitals.hrRestingBaseline,
        systolic: POPULATION_DEFAULTS.vitals.systolicBaseline,
        diastolic: POPULATION_DEFAULTS.vitals.diastolicBaseline,
        spo2: POPULATION_DEFAULTS.vitals.spo2Baseline,
        hba1c: POPULATION_DEFAULTS.metabolic.hba1cBaseline,
        cholesterol: POPULATION_DEFAULTS.metabolic.cholesterolBaseline,
        glucose: POPULATION_DEFAULTS.metabolic.glucoseBaseline,
      },
    };
  }
}

// Helper functions for pipeline orchestrator
export function getCalibrationStateBaselines(calibration: UnifiedCalibration): Record<string, number> {
  return {
    hr: calibration.baselines?.hr || POPULATION_DEFAULTS.vitals.hrRestingBaseline,
    systolic: calibration.baselines?.systolic || POPULATION_DEFAULTS.vitals.systolicBaseline,
    diastolic: calibration.baselines?.diastolic || POPULATION_DEFAULTS.vitals.diastolicBaseline,
    spo2: calibration.baselines?.spo2 || POPULATION_DEFAULTS.vitals.spo2Baseline,
    hba1c: calibration.baselines?.hba1c || POPULATION_DEFAULTS.metabolic.hba1cBaseline,
    glucose: calibration.baselines?.glucose || POPULATION_DEFAULTS.metabolic.glucoseBaseline,
    cholesterol: calibration.baselines?.cholesterol || POPULATION_DEFAULTS.metabolic.cholesterolBaseline,
  };
}

export function getLabAnchorsFromCalibration(calibration: UnifiedCalibration): Record<string, number> | null {
  if (!calibration.hasLabCalibration) return null;
  
  const labAnchors: Record<string, number> = {};
  for (const anchor of calibration.anchors) {
    if (anchor.sourceType === 'clinical') {
      labAnchors[anchor.metricType] = anchor.anchorValue;
    }
  }
  return Object.keys(labAnchors).length > 0 ? labAnchors : null;
}

export async function getCalibrationAnchor(
  userId: string,
  metricType: string
): Promise<CalibrationAnchor | null> {
  try {
    const { data, error } = await supabase
      .from('acuvital_unified_anchors')
      .select('*')
      .eq('user_id', userId)
      .eq('metric_type', metricType)
      .eq('is_active', true)
      .order('source_date', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;

    return {
      metricType: data.metric_type,
      anchorValue: data.anchor_value,
      anchorUnit: data.anchor_unit,
      sourceType: data.source_type as CalibrationAnchor['sourceType'],
      sourceDate: data.source_date,
      riskBand: data.risk_band || undefined,
      valueRange: data.value_range || undefined,
    };
  } catch {
    return null;
  }
}
