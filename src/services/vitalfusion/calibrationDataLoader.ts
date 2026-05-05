/**
 * Calibration Data Loader
 * Legacy compatibility layer - redirects to unified calibration
 */

import { supabase } from '@/integrations/supabase/client';
import { loadUnifiedCalibration } from './calibration/unifiedCalibrationLoader';

export interface CalibrationData {
  userId: string;
  calibrations: Array<{
    metricType: string;
    value: number;
    unit: string;
    source: string;
    date: string;
  }>;
  isCalibrated: boolean;
  calibrationDepth: number;
}

export async function loadCalibrationData(userId: string): Promise<CalibrationData> {
  const unified = await loadUnifiedCalibration(userId);

  return {
    userId,
    calibrations: unified.anchors.map(a => ({
      metricType: a.metricType,
      value: a.anchorValue,
      unit: a.anchorUnit,
      source: a.sourceType,
      date: a.sourceDate,
    })),
    isCalibrated: unified.isCalibrated,
    calibrationDepth: unified.calibrationDepth,
  };
}

export async function getSyntheticTrainingData(userId: string): Promise<{
  samples: Array<{
    input: Record<string, number>;
    target: Record<string, number>;
    weight: number;
  }>;
}> {
  // Load calibration for personalized synthetic data generation
  const calibration = await loadUnifiedCalibration(userId);
  
  // Generate synthetic samples based on calibration anchors
  const samples: Array<{
    input: Record<string, number>;
    target: Record<string, number>;
    weight: number;
  }> = [];

  // Create variations around calibration anchors
  for (const anchor of calibration.anchors) {
    const baseValue = anchor.anchorValue;
    
    // Generate 5 synthetic samples per anchor
    for (let i = 0; i < 5; i++) {
      const variation = (Math.random() - 0.5) * 0.1 * baseValue; // ±5% variation
      samples.push({
        input: { [anchor.metricType]: baseValue + variation },
        target: { [anchor.metricType]: baseValue },
        weight: 0.8 + Math.random() * 0.2, // Weight 0.8-1.0
      });
    }
  }

  return { samples };
}

export async function getCalibrationForTraining(userId: string): Promise<Record<string, number>> {
  const unified = await loadUnifiedCalibration(userId);
  
  const result: Record<string, number> = {};
  for (const anchor of unified.anchors) {
    result[anchor.metricType] = anchor.anchorValue;
  }
  
  return result;
}

// Types for platform-wide calibration (used by fine-tuning engine)
export interface FitzpatrickCorrectionCurve {
  fitzpatrickType: string;
  gain: number;
  offset: number;
  melaninIndex?: number;
  curveParams?: { a: number; b: number; c: number };
}

export interface SyntheticTrainingRecord {
  id: string;
  fitzpatrick_scale: string | null;
  ethnicity: string | null;
  age: number | null;
  gender: string | null;
  synthetic_vitals: Record<string, unknown>;
  rppg_signals?: number[];
}

export interface AIBiomarkerReading {
  id: string;
  user_id: string;
  vitals: Record<string, unknown>;
  confidence_score?: number;
  created_at: string;
}

export interface VBSEBaselineRecord {
  id: string;
  user_id: string;
  baseline_values: Record<string, number>;
}

export interface PlatformCalibrationData {
  totalUsers: number;
  totalReadings: number;
  syntheticTrainingData: SyntheticTrainingRecord[];
  biomarkerReadings: AIBiomarkerReading[];
  fitzpatrickCorrectionCurves: Map<string, FitzpatrickCorrectionCurve>;
  fitzpatrickDistribution: Record<string, number>;
  // Additional properties for fine-tuning engine
  labCalibrations: Array<{ id: string; values: Record<string, number> }>;
  vbseBaselines: VBSEBaselineRecord[];
  abseBaselines: Array<{ id: string; values: Record<string, number> }>;
}

export async function loadAllPlatformCalibrations(): Promise<PlatformCalibrationData> {
  // Return stub data for platform-wide calibrations
  return {
    totalUsers: 0,
    totalReadings: 0,
    syntheticTrainingData: [],
    biomarkerReadings: [],
    fitzpatrickCorrectionCurves: new Map(),
    fitzpatrickDistribution: { I: 0.1, II: 0.2, III: 0.3, IV: 0.2, V: 0.15, VI: 0.05 },
    labCalibrations: [],
    vbseBaselines: [],
    abseBaselines: [],
  };
}
