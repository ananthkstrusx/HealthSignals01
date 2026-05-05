import { supabase } from '@/integrations/supabase/client';

export interface EcgBiomarkerPrediction {
  id: string;
  user_id: string;
  ecg_analysis_id?: string;
  predicted_hemoglobin?: number;
  predicted_hba1c?: number;
  predicted_cholesterol?: number;
  predicted_bilirubin?: number;
  predicted_ldl?: number;
  predicted_hdl?: number;
  predicted_triglycerides?: number;
  hemoglobin_confidence?: number;
  hba1c_confidence?: number;
  cholesterol_confidence?: number;
  bilirubin_confidence?: number;
  contributing_features?: Record<string, any>;
  model_version?: string;
  prediction_method?: string;
  age_group?: string;
  gender?: string;
  ethnicity?: string;
  region?: string;
  fitzpatrick_scale?: string;
  is_chronic_patient?: boolean;
  chronic_conditions?: string[];
  created_at: string;
  updated_at: string;
}

export interface EcgRppgFusion {
  id: string;
  user_id: string;
  ecg_analysis_id?: string;
  biomarker_reading_id?: string;
  ecg_signal: Record<string, any>;
  rppg_signal: Record<string, any>;
  signal_alignment?: Record<string, any>;
  fused_heart_rate?: number;
  fused_hrv?: number;
  fused_spo2?: number;
  predicted_stress_index?: number;
  predicted_fatigue_level?: string;
  fused_biomarker_predictions?: Record<string, any>;
  signal_quality_score?: number;
  motion_artifacts_detected?: boolean;
  alignment_confidence?: number;
  anomalies_detected?: any[];
  early_warning_indicators?: Record<string, any>;
  age_group?: string;
  gender?: string;
  ethnicity?: string;
  region?: string;
  fitzpatrick_scale?: string;
  created_at: string;
  updated_at: string;
}

export interface SyntheticEcgData {
  id: string;
  ecg_waveform: Record<string, any>;
  lead_count?: number;
  sampling_rate?: number;
  duration_seconds?: number;
  target_hemoglobin?: number;
  target_hba1c?: number;
  target_cholesterol?: number;
  target_bilirubin?: number;
  synthetic_age?: number;
  synthetic_gender?: string;
  synthetic_ethnicity?: string;
  synthetic_region?: string;
  synthetic_fitzpatrick?: string;
  scenario_type?: string;
  arrhythmia_type?: string;
  progression_stage?: number;
  generation_method?: string;
  noise_level?: number;
  artifact_types?: string[];
  synthetic_quality_score?: number;
  validation_status?: string;
  created_at: string;
}

export interface DemographicAnalytics {
  id: string;
  age_group: string;
  gender: string;
  ethnicity: string;
  region: string;
  fitzpatrick_scale?: string;
  total_predictions?: number;
  avg_hemoglobin?: number;
  avg_hba1c?: number;
  avg_cholesterol?: number;
  avg_prediction_confidence?: number;
  demographic_accuracy?: number;
  demographic_bias_score?: number;
  fairness_metrics?: Record<string, any>;
  chronic_patient_count?: number;
  chronic_conditions_distribution?: Record<string, any>;
  last_updated: string;
}

// rECHOmmend: Predict biomarkers from ECG
export async function predictBiomarkersFromEcg(
  userId: string,
  ecgAnalysisId: string,
  ecgData: Record<string, any>,
  demographics?: {
    age_group?: string;
    gender?: string;
    ethnicity?: string;
    region?: string;
    fitzpatrick_scale?: string;
    is_chronic_patient?: boolean;
    chronic_conditions?: string[];
  }
): Promise<EcgBiomarkerPrediction | null> {
  try {
    const { data, error } = await supabase.functions.invoke('ecg-biomarker-prediction', {
      body: {
        user_id: userId,
        ecg_analysis_id: ecgAnalysisId,
        ecg_data: ecgData,
        demographics
      }
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error predicting biomarkers from ECG:', error);
    return null;
  }
}

// MCMED: Cross-modal ECG+SpectraSense fusion
export async function fuseEcgAndSpectraSense(
  userId: string,
  ecgSignal: Record<string, any>,
  spectraSenseSignal: Record<string, any>,
  demographics?: {
    age_group?: string;
    gender?: string;
    ethnicity?: string;
    region?: string;
    fitzpatrick_scale?: string;
  }
): Promise<EcgRppgFusion | null> {
  try {
    const { data, error } = await supabase.functions.invoke('ecg-rppg-fusion', {
      body: {
        user_id: userId,
        ecg_signal: ecgSignal,
        rppg_signal: spectraSenseSignal,
        demographics
      }
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fusing ECG and SpectraSense:', error);
    return null;
  }
}

// Legacy alias for backward compatibility
export const fuseEcgAndRppg = fuseEcgAndSpectraSense;

// GenECG: Generate synthetic ECG data
export async function generateSyntheticEcg(
  targetBiomarkers: {
    hemoglobin?: number;
    hba1c?: number;
    cholesterol?: number;
    bilirubin?: number;
  },
  demographics: {
    age: number;
    gender: string;
    ethnicity: string;
    region: string;
    fitzpatrick: string;
  },
  scenarioType: string,
  count: number = 100
): Promise<SyntheticEcgData[] | null> {
  try {
    const { data, error } = await supabase.functions.invoke('generate-synthetic-ecg', {
      body: {
        target_biomarkers: targetBiomarkers,
        demographics,
        scenario_type: scenarioType,
        count
      }
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error generating synthetic ECG:', error);
    return null;
  }
}

// Fetch user's ECG-biomarker predictions
export async function getUserEcgBiomarkerPredictions(
  userId: string
): Promise<EcgBiomarkerPrediction[]> {
  const { data, error } = await supabase
    .from('ecg_biomarker_predictions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching ECG biomarker predictions:', error);
    return [];
  }

  return (data || []) as EcgBiomarkerPrediction[];
}

// Fetch ECG+SpectraSense fusion results
export async function getUserEcgSpectraSenseFusion(
  userId: string
): Promise<EcgRppgFusion[]> {
  const { data, error } = await supabase
    .from('ecg_rppg_fusion')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching ECG+SpectraSense fusion:', error);
    return [];
  }

  return (data || []) as EcgRppgFusion[];
}

// Legacy alias for backward compatibility
export const getUserEcgRppgFusion = getUserEcgSpectraSenseFusion;

// Fetch demographic analytics (restricted to specific emails)
export async function getDemographicAnalytics(): Promise<DemographicAnalytics[]> {
  const { data, error } = await supabase
    .from('ecg_biomarker_demographics')
    .select('*')
    .order('last_updated', { ascending: false });

  if (error) {
    console.error('Error fetching demographic analytics:', error);
    return [];
  }

  return (data || []) as DemographicAnalytics[];
}

// Fetch synthetic ECG dataset (restricted to specific emails)
export async function getSyntheticEcgDataset(): Promise<SyntheticEcgData[]> {
  const { data, error } = await supabase
    .from('synthetic_ecg_dataset')
    .select('*')
    .order('created_at', { ascending: false})
    .limit(100);

  if (error) {
    console.error('Error fetching synthetic ECG dataset:', error);
    return [];
  }

  return (data || []) as SyntheticEcgData[];
}
