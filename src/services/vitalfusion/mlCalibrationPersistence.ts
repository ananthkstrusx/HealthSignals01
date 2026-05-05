/**
 * ML Calibration Persistence Service
 * Computes, persists, and fetches ML-trained calibration adjustments from synthetic data
 */

import { supabase } from '@/integrations/supabase/client';
import {
  BiomarkerCategory,
  TrainingDerivedCalibration,
  MLTrainedCalibration,
  SyntheticDataStatistics,
  CalibrationComputeResult,
  BIOMARKER_CATEGORIES,
  DEFAULT_CALIBRATION,
} from '@/types/mlCalibration';

// Target reference values for calibration (clinical norms)
const REFERENCE_VALUES: Record<string, { mean: number; tolerance: number }> = {
  // Vitals
  heart_rate: { mean: 72, tolerance: 15 },
  respiration_rate: { mean: 16, tolerance: 4 },
  blood_pressure_systolic: { mean: 120, tolerance: 20 },
  blood_pressure_diastolic: { mean: 80, tolerance: 12 },
  spo2: { mean: 97, tolerance: 2 },
  temperature: { mean: 98.6, tolerance: 1.0 },
  
  // Metabolic
  hba1c: { mean: 5.5, tolerance: 0.8 },
  blood_glucose: { mean: 95, tolerance: 20 },
  hemoglobin: { mean: 13.5, tolerance: 2.0 },
  total_cholesterol: { mean: 200, tolerance: 40 },
  bilirubin: { mean: 0.8, tolerance: 0.4 },
  
  // Renal
  creatinine: { mean: 1.0, tolerance: 0.3 },
  blood_urea_nitrogen: { mean: 15, tolerance: 7 },
  
  // Electrolytes
  sodium: { mean: 140, tolerance: 5 },
  potassium: { mean: 4.2, tolerance: 0.5 },
  chloride: { mean: 102, tolerance: 5 },
  bicarbonate: { mean: 24, tolerance: 3 },
};

/**
 * Compute calibration adjustment from synthetic data statistics
 */
export function computeCalibrationFromStatistics(
  stats: SyntheticDataStatistics
): CalibrationComputeResult {
  const reference = REFERENCE_VALUES[stats.biomarker] || { mean: stats.targetMean, tolerance: stats.stdDev };
  
  // Compute bias correction (difference between observed mean and target)
  const bias_correction = reference.mean - stats.mean;
  
  // Compute adjustment factor (ratio to scale values toward target)
  const adjustment_factor = stats.mean !== 0 
    ? reference.mean / stats.mean 
    : 1.0;
  
  // Clamp adjustment factor to reasonable bounds (±20%)
  const clamped_adjustment = Math.max(0.8, Math.min(1.2, adjustment_factor));
  
  // Compute confidence based on sample count and statistical spread
  const sampleConfidence = Math.min(1.0, stats.sampleCount / 1000); // Max confidence at 1000+ samples
  const spreadConfidence = reference.tolerance / (stats.stdDev + 0.01); // Better confidence if our spread is within tolerance
  const normalizedSpreadConfidence = Math.min(1.0, spreadConfidence);
  
  const confidence = (sampleConfidence * 0.6 + normalizedSpreadConfidence * 0.4);
  
  return {
    biomarker: stats.biomarker,
    category: BIOMARKER_CATEGORIES[stats.biomarker] || 'metabolic',
    adjustment_factor: clamped_adjustment,
    bias_correction: Math.max(-10, Math.min(10, bias_correction)), // Clamp bias
    confidence: Math.round(confidence * 100) / 100,
    statistics: stats,
  };
}

/**
 * Persist training calibration to database
 */
export async function persistTrainingCalibration(
  userId: string,
  biomarker: string,
  calibration: CalibrationComputeResult,
  _trainingSessionId?: string
): Promise<boolean> {
  try {
    // Use existing table columns: calibration_factor, reference_value, notes, last_calibrated
    const calibrationData = {
      user_id: userId,
      biomarker_type: biomarker,
      calibration_factor: calibration.adjustment_factor,
      reference_value: calibration.statistics.targetMean,
      last_calibrated: new Date().toISOString(),
      notes: JSON.stringify({
        ml_trained: true,
        sample_count: calibration.statistics.sampleCount,
        confidence: calibration.confidence,
        bias_correction: calibration.bias_correction,
        category: calibration.category,
        mean: calibration.statistics.mean,
        target_mean: calibration.statistics.targetMean,
        std_dev: calibration.statistics.stdDev,
      }),
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from('biomarker_calibration_settings')
      .upsert(calibrationData, { 
        onConflict: 'user_id,biomarker_type',
        ignoreDuplicates: false 
      });

    if (error) {
      console.error('Failed to persist calibration:', error);
      return false;
    }

    console.log(`✅ Persisted ML calibration for ${biomarker}:`, {
      adjustment: calibration.adjustment_factor.toFixed(4),
      bias: calibration.bias_correction.toFixed(4),
      confidence: calibration.confidence,
      samples: calibration.statistics.sampleCount,
    });

    return true;
  } catch (error) {
    console.error('Error persisting calibration:', error);
    return false;
  }
}

/**
 * Fetch active calibrations for a user (or global fallback)
 */
export async function fetchActiveCalibrations(
  userId: string
): Promise<MLTrainedCalibration> {
  try {
    // First try user-specific calibrations
    let { data: userCalibrations, error: userError } = await supabase
      .from('biomarker_calibration_settings')
      .select('biomarker_type, calibration_factor, reference_value, updated_at, notes')
      .eq('user_id', userId);

    // Filter for ML-trained calibrations with reasonable confidence
    const validUserCal = userCalibrations?.filter(c => {
      if (!c.notes) return c.calibration_factor !== null;
      try {
        const parsed = JSON.parse(c.notes);
        return parsed.ml_trained && (parsed.confidence ?? 0) > 0.3;
      } catch {
        return c.calibration_factor !== null;
      }
    }) || [];

    if (userError) {
      console.warn('Error fetching user calibrations:', userError);
    }

    // If no user calibrations, try global calibrations  
    if (!validUserCal.length) {
      const { data: globalCalibrations, error: globalError } = await supabase
        .from('biomarker_calibration_settings')
        .select('biomarker_type, calibration_factor, reference_value, updated_at, notes')
        .eq('user_id', 'global');

      const validGlobalCal = globalCalibrations?.filter(c => {
        if (!c.notes) return c.calibration_factor !== null;
        try {
          const parsed = JSON.parse(c.notes);
          return parsed.ml_trained && (parsed.confidence ?? 0) > 0.3;
        } catch {
          return c.calibration_factor !== null;
        }
      }) || [];

      if (globalError) {
        console.warn('Error fetching global calibrations:', globalError);
      }

      if (validGlobalCal.length) {
        return transformCalibrationData(validGlobalCal, 'global');
      }
    }

    if (validUserCal.length) {
      return transformCalibrationData(validUserCal, 'user');
    }

    // Return defaults if no calibrations found
    return { ...DEFAULT_CALIBRATION };
  } catch (error) {
    console.error('Error fetching calibrations:', error);
    return { ...DEFAULT_CALIBRATION };
  }
}

/**
 * Transform database calibration data to MLTrainedCalibration format
 */
function transformCalibrationData(
  data: Array<{
    biomarker_type: string;
    calibration_factor: number | null;
    reference_value: number | null;
    updated_at: string;
    notes: string | null;
  }>,
  source: 'user' | 'global'
): MLTrainedCalibration {
  const result = { ...DEFAULT_CALIBRATION };
  result.source = source;
  result.fetch_timestamp = new Date().toISOString();

  // Map biomarker types to calibration keys
  const biomarkerToKey: Record<string, keyof MLTrainedCalibration> = {
    heart_rate: 'hr_adjustment',
    respiration_rate: 'rr_adjustment',
    blood_pressure_systolic: 'bp_systolic_adjustment',
    blood_pressure_diastolic: 'bp_diastolic_adjustment',
    spo2: 'spo2_adjustment',
    temperature: 'temperature_adjustment',
    hba1c: 'hba1c_adjustment',
    blood_glucose: 'glucose_adjustment',
    hemoglobin: 'hemoglobin_adjustment',
    total_cholesterol: 'cholesterol_adjustment',
    bilirubin: 'bilirubin_adjustment',
    creatinine: 'creatinine_adjustment',
    blood_urea_nitrogen: 'bun_adjustment',
    egfr: 'egfr_adjustment',
    sodium: 'sodium_adjustment',
    potassium: 'potassium_adjustment',
    chloride: 'chloride_adjustment',
    bicarbonate: 'bicarbonate_adjustment',
  };

  let totalConfidence = 0;
  let count = 0;

  for (const calibration of data) {
    const key = biomarkerToKey[calibration.biomarker_type];
    if (key && calibration.calibration_factor !== null) {
      (result as any)[key] = calibration.calibration_factor;
      // Extract confidence from notes JSON if available
      let confidence = 0.5;
      if (calibration.notes) {
        try {
          const parsed = JSON.parse(calibration.notes);
          confidence = parsed.confidence ?? 0.5;
        } catch { /* use default */ }
      }
      totalConfidence += confidence;
      count++;
    }
  }

  result.confidence_score = count > 0 ? totalConfidence / count : 0.5;

  return result;
}

/**
 * Compute statistics from synthetic dataset
 */
export function computeStatisticsFromDataset(
  dataset: any[],
  biomarker: string,
  valueExtractor: (item: any) => number | null
): SyntheticDataStatistics | null {
  const values = dataset
    .map(valueExtractor)
    .filter((v): v is number => v !== null && !isNaN(v));

  if (values.length === 0) {
    return null;
  }

  const sorted = [...values].sort((a, b) => a - b);
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  const stdDev = Math.sqrt(variance);

  const reference = REFERENCE_VALUES[biomarker];
  const targetMean = reference?.mean || mean;

  return {
    biomarker,
    mean,
    stdDev,
    targetMean,
    sampleCount: values.length,
    minValue: sorted[0],
    maxValue: sorted[sorted.length - 1],
    percentile_25: sorted[Math.floor(sorted.length * 0.25)],
    percentile_75: sorted[Math.floor(sorted.length * 0.75)],
  };
}

/**
 * Batch persist calibrations for multiple biomarkers
 */
export async function batchPersistCalibrations(
  userId: string,
  calibrations: CalibrationComputeResult[],
  trainingSessionId?: string
): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;

  for (const calibration of calibrations) {
    const result = await persistTrainingCalibration(
      userId,
      calibration.biomarker,
      calibration,
      trainingSessionId
    );
    if (result) {
      success++;
    } else {
      failed++;
    }
  }

  console.log(`📊 Batch calibration persistence: ${success} succeeded, ${failed} failed`);
  return { success, failed };
}

export const mlCalibrationPersistence = {
  computeCalibrationFromStatistics,
  persistTrainingCalibration,
  fetchActiveCalibrations,
  computeStatisticsFromDataset,
  batchPersistCalibrations,
};
