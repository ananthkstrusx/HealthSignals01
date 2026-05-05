
import { supabase } from '@/integrations/supabase/client';

// Type definitions
export interface SignalResamplerSettings {
  target_frequency: number;
  method: 'linear' | 'cubic' | 'nearest';
}

export interface RPeakSettings {
  threshold: number;
  min_distance: number;
}

export interface DenoisingSettings {
  method: string;
  noise_types: string[];
}

export interface SpectroTemporalSettings {
  stft_window: number;
  wavelet_type: string;
  fusion_method: string;
}

export interface ContrastiveSettings {
  temperature: number;
  embedding_dim: number;
}

export interface ModelConfig {
  conv_layers: number;
  lstm_units: number;
  attention: boolean;
}

export interface UncertaintySettings {
  dropout_rate: number;
  num_samples: number;
}

export interface CalibrationSettings {
  method: string;
  validation_split: number;
}

export interface ClassWeights {
  [key: string]: number;
}

export interface ThresholdSettings {
  confidence_threshold: number;
  alert_threshold: number;
}

export interface ExplainabilitySettings {
  background_samples: number;
  feature_importance: boolean;
}

export interface ONNXQuantization {
  enabled: boolean;
  precision: string;
  optimization_level: string;
}

export interface EdgeDeploymentSettings {
  target_devices: string[];
  max_model_size_mb: number;
}

export interface AlertingConfig {
  channels: string[];
  escalation_rules: any[];
}

export interface NotificationThresholds {
  critical: number;
  high: number;
  medium: number;
}

// Main configuration interfaces
export interface EcgPreprocessingConfig {
  id: string;
  user_id: string;
  config_name: string;
  signal_resampler_settings: SignalResamplerSettings;
  r_peak_detector_type: string;
  r_peak_settings: RPeakSettings;
  denoising_settings: DenoisingSettings;
  spectro_temporal_settings: SpectroTemporalSettings;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EcgRepresentationModel {
  id: string;
  user_id: string;
  model_name: string;
  model_type: 'contrastive_encoder' | 'variational_autoencoder' | 'transformer';
  contrastive_settings: ContrastiveSettings;
  auxiliary_tasks: string[];
  dropedge_rate: number;
  training_metadata: Record<string, any>;
  model_weights_path?: string;
  performance_metrics: Record<string, any>;
  is_deployed: boolean;
  created_at: string;
  updated_at: string;
}

export interface EcgClassificationConfig {
  id: string;
  user_id: string;
  classifier_name: string;
  architecture_type: 'transformer' | 'conv_bilstm_hybrid' | 'resnet_lstm' | 'attention_cnn';
  model_config: ModelConfig;
  uncertainty_method: string;
  uncertainty_settings: UncertaintySettings;
  calibration_settings: CalibrationSettings;
  class_weights: ClassWeights;
  threshold_settings: ThresholdSettings;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EcgPostprocessingConfig {
  id: string;
  user_id: string;
  config_name: string;
  explainability_methods: string[];
  explainability_settings: ExplainabilitySettings;
  onnx_quantization: ONNXQuantization;
  edge_deployment_settings: EdgeDeploymentSettings;
  alerting_config: AlertingConfig;
  notification_thresholds: NotificationThresholds;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EnhancedEcgAnalysis {
  id: string;
  user_id: string;
  ecg_data: Record<string, any>;
  preprocessing_config_id?: string;
  representation_model_id?: string;
  classification_config_id?: string;
  postprocessing_config_id?: string;
  
  // Preprocessing results
  preprocessed_signals: Record<string, any>;
  r_peaks_detected: any[];
  signal_quality_score?: number;
  noise_characteristics: Record<string, any>;
  
  // Representation learning results
  learned_embeddings: Record<string, any>;
  auxiliary_predictions: Record<string, any>;
  
  // Classification results
  arrhythmia_predictions: Record<string, any>;
  uncertainty_scores: Record<string, any>;
  calibrated_probabilities: Record<string, any>;
  confidence_intervals: Record<string, any>;
  
  // Postprocessing results
  explainability_maps: Record<string, any>;
  feature_importance: Record<string, any>;
  alert_triggered: boolean;
  alert_severity?: string;
  alert_message?: string;
  
  // Performance metrics
  processing_time_ms?: number;
  model_performance: Record<string, any>;
  
  created_at: string;
  updated_at: string;
}

// ECG Image Analysis interface
export interface EcgImageAnalysis {
  id: string;
  user_id: string;
  image_url: string;
  image_type: '1-lead' | '12-lead';
  source_type: 'upload' | 'live_feed' | 'camera';
  original_filename?: string;
  file_size?: number;
  analysis_status: 'pending' | 'processing' | 'completed' | 'failed';
  ai_results: Record<string, any>;
  confidence_score?: number;
  detected_rhythms: any[];
  abnormalities: any[];
  measurements: Record<string, any>;
  recommendations?: string[];
  processing_time_ms?: number;
  error_message?: string;
  created_at: string;
  updated_at: string;
}

// ECG Live Feed Session interface
export interface EcgLiveFeedSession {
  id: string;
  user_id: string;
  session_name: string;
  feed_type: 'camera' | 'device' | 'simulator';
  lead_configuration: '1-lead' | '12-lead';
  session_status: 'active' | 'paused' | 'stopped' | 'completed';
  duration_seconds: number;
  sample_rate: number;
  data_quality_score?: number;
  real_time_analysis: Record<string, any>;
  captured_frames: number;
  session_metadata: Record<string, any>;
  started_at?: string;
  ended_at?: string;
  created_at: string;
  updated_at: string;
}

// Helper function to safely parse JSON
const safeJsonParse = (value: any, fallback: any = {}): any => {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return value || fallback;
};

// Validation functions for enum types
const validateModelType = (type: string): EcgRepresentationModel['model_type'] => {
  const validTypes: EcgRepresentationModel['model_type'][] = ['contrastive_encoder', 'variational_autoencoder', 'transformer'];
  return validTypes.includes(type as any) ? type as EcgRepresentationModel['model_type'] : 'contrastive_encoder';
};

const validateArchitectureType = (type: string): EcgClassificationConfig['architecture_type'] => {
  const validTypes: EcgClassificationConfig['architecture_type'][] = ['transformer', 'conv_bilstm_hybrid', 'resnet_lstm', 'attention_cnn'];
  return validTypes.includes(type as any) ? type as EcgClassificationConfig['architecture_type'] : 'conv_bilstm_hybrid';
};

export class EnhancedEcgService {
  // Preprocessing Configuration Methods
  static async createPreprocessingConfig(
    config: Omit<EcgPreprocessingConfig, 'id' | 'created_at' | 'updated_at'>
  ): Promise<EcgPreprocessingConfig | null> {
    try {
      const { data, error } = await supabase
        .from('ecg_preprocessing_configs')
        .insert({
          ...config,
          signal_resampler_settings: config.signal_resampler_settings as any,
          r_peak_settings: config.r_peak_settings as any,
          denoising_settings: config.denoising_settings as any,
          spectro_temporal_settings: config.spectro_temporal_settings as any
        })
        .select()
        .single();

      if (error) throw error;
      return this.parsePreprocessingConfig(data);
    } catch (error) {
      console.error('Error creating preprocessing config:', error);
      return null;
    }
  }

  static async getPreprocessingConfigs(userId: string): Promise<EcgPreprocessingConfig[]> {
    try {
      const { data, error } = await supabase
        .from('ecg_preprocessing_configs')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data?.map(this.parsePreprocessingConfig) || [];
    } catch (error) {
      console.error('Error fetching preprocessing configs:', error);
      return [];
    }
  }

  private static parsePreprocessingConfig(data: any): EcgPreprocessingConfig {
    return {
      ...data,
      signal_resampler_settings: safeJsonParse(data.signal_resampler_settings, { target_frequency: 250, method: 'linear' }),
      r_peak_settings: safeJsonParse(data.r_peak_settings, { threshold: 0.6, min_distance: 150 }),
      denoising_settings: safeJsonParse(data.denoising_settings, { method: 'biGRU', noise_types: ['powerline', 'baseline', 'muscle'] }),
      spectro_temporal_settings: safeJsonParse(data.spectro_temporal_settings, { stft_window: 256, wavelet_type: 'db4', fusion_method: 'concat' })
    };
  }

  // Representation Model Methods
  static async createRepresentationModel(
    model: Omit<EcgRepresentationModel, 'id' | 'created_at' | 'updated_at'>
  ): Promise<EcgRepresentationModel | null> {
    try {
      const { data, error } = await supabase
        .from('ecg_representation_models')
        .insert({
          ...model,
          contrastive_settings: model.contrastive_settings as any,
          auxiliary_tasks: model.auxiliary_tasks as any,
          training_metadata: model.training_metadata as any,
          performance_metrics: model.performance_metrics as any
        })
        .select()
        .single();

      if (error) throw error;
      return this.parseRepresentationModel(data);
    } catch (error) {
      console.error('Error creating representation model:', error);
      return null;
    }
  }

  static async getRepresentationModels(userId: string): Promise<EcgRepresentationModel[]> {
    try {
      const { data, error } = await supabase
        .from('ecg_representation_models')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data?.map(this.parseRepresentationModel) || [];
    } catch (error) {
      console.error('Error fetching representation models:', error);
      return [];
    }
  }

  private static parseRepresentationModel(data: any): EcgRepresentationModel {
    return {
      ...data,
      model_type: validateModelType(data.model_type),
      contrastive_settings: safeJsonParse(data.contrastive_settings, { temperature: 0.07, embedding_dim: 128 }),
      auxiliary_tasks: safeJsonParse(data.auxiliary_tasks, ['hrv_prediction', 'signal_quality', 'noise_level']),
      training_metadata: safeJsonParse(data.training_metadata, {}),
      performance_metrics: safeJsonParse(data.performance_metrics, {})
    };
  }

  // Classification Configuration Methods
  static async createClassificationConfig(
    config: Omit<EcgClassificationConfig, 'id' | 'created_at' | 'updated_at'>
  ): Promise<EcgClassificationConfig | null> {
    try {
      const { data, error } = await supabase
        .from('ecg_classification_configs')
        .insert({
          ...config,
          model_config: config.model_config as any,
          uncertainty_settings: config.uncertainty_settings as any,
          calibration_settings: config.calibration_settings as any,
          class_weights: config.class_weights as any,
          threshold_settings: config.threshold_settings as any
        })
        .select()
        .single();

      if (error) throw error;
      return this.parseClassificationConfig(data);
    } catch (error) {
      console.error('Error creating classification config:', error);
      return null;
    }
  }

  static async getClassificationConfigs(userId: string): Promise<EcgClassificationConfig[]> {
    try {
      const { data, error } = await supabase
        .from('ecg_classification_configs')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data?.map(this.parseClassificationConfig) || [];
    } catch (error) {
      console.error('Error fetching classification configs:', error);
      return [];
    }
  }

  private static parseClassificationConfig(data: any): EcgClassificationConfig {
    return {
      ...data,
      architecture_type: validateArchitectureType(data.architecture_type),
      model_config: safeJsonParse(data.model_config, { conv_layers: 3, lstm_units: 64, attention: true }),
      uncertainty_settings: safeJsonParse(data.uncertainty_settings, { dropout_rate: 0.2, num_samples: 10 }),
      calibration_settings: safeJsonParse(data.calibration_settings, { method: 'temperature_scaling', validation_split: 0.2 }),
      class_weights: safeJsonParse(data.class_weights, { normal: 1.0, atrial_fibrillation: 2.0, ventricular: 3.0 }),
      threshold_settings: safeJsonParse(data.threshold_settings, { confidence_threshold: 0.8, alert_threshold: 0.9 })
    };
  }

  // Postprocessing Configuration Methods
  static async createPostprocessingConfig(
    config: Omit<EcgPostprocessingConfig, 'id' | 'created_at' | 'updated_at'>
  ): Promise<EcgPostprocessingConfig | null> {
    try {
      const { data, error } = await supabase
        .from('ecg_postprocessing_configs')
        .insert({
          ...config,
          explainability_methods: config.explainability_methods as any,
          explainability_settings: config.explainability_settings as any,
          onnx_quantization: config.onnx_quantization as any,
          edge_deployment_settings: config.edge_deployment_settings as any,
          alerting_config: config.alerting_config as any,
          notification_thresholds: config.notification_thresholds as any
        })
        .select()
        .single();

      if (error) throw error;
      return this.parsePostprocessingConfig(data);
    } catch (error) {
      console.error('Error creating postprocessing config:', error);
      return null;
    }
  }

  static async getPostprocessingConfigs(userId: string): Promise<EcgPostprocessingConfig[]> {
    try {
      const { data, error } = await supabase
        .from('ecg_postprocessing_configs')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data?.map(this.parsePostprocessingConfig) || [];
    } catch (error) {
      console.error('Error fetching postprocessing configs:', error);
      return [];
    }
  }

  private static parsePostprocessingConfig(data: any): EcgPostprocessingConfig {
    return {
      ...data,
      explainability_methods: safeJsonParse(data.explainability_methods, ['shap', 'grad_cam', 'attention_visualization']),
      explainability_settings: safeJsonParse(data.explainability_settings, { background_samples: 100, feature_importance: true }),
      onnx_quantization: safeJsonParse(data.onnx_quantization, { enabled: true, precision: 'int8', optimization_level: 'all' }),
      edge_deployment_settings: safeJsonParse(data.edge_deployment_settings, { target_devices: ['mobile', 'wearable'], max_model_size_mb: 50 }),
      alerting_config: safeJsonParse(data.alerting_config, { channels: ['email', 'push'], escalation_rules: [] }),
      notification_thresholds: safeJsonParse(data.notification_thresholds, { critical: 0.95, high: 0.85, medium: 0.7 })
    };
  }

  // Enhanced ECG Analysis Methods
  static async createEnhancedAnalysis(
    analysis: Omit<EnhancedEcgAnalysis, 'id' | 'created_at' | 'updated_at'>
  ): Promise<EnhancedEcgAnalysis | null> {
    try {
      const { data, error } = await supabase
        .from('enhanced_ecg_analyses')
        .insert({
          ...analysis,
          ecg_data: analysis.ecg_data as any,
          preprocessed_signals: analysis.preprocessed_signals as any,
          r_peaks_detected: analysis.r_peaks_detected as any,
          noise_characteristics: analysis.noise_characteristics as any,
          learned_embeddings: analysis.learned_embeddings as any,
          auxiliary_predictions: analysis.auxiliary_predictions as any,
          arrhythmia_predictions: analysis.arrhythmia_predictions as any,
          uncertainty_scores: analysis.uncertainty_scores as any,
          calibrated_probabilities: analysis.calibrated_probabilities as any,
          confidence_intervals: analysis.confidence_intervals as any,
          explainability_maps: analysis.explainability_maps as any,
          feature_importance: analysis.feature_importance as any,
          model_performance: analysis.model_performance as any
        })
        .select()
        .single();

      if (error) throw error;
      return this.parseEnhancedAnalysis(data);
    } catch (error) {
      console.error('Error creating enhanced analysis:', error);
      return null;
    }
  }

  static async getEnhancedAnalyses(userId: string): Promise<EnhancedEcgAnalysis[]> {
    try {
      const { data, error } = await supabase
        .from('enhanced_ecg_analyses')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data?.map(this.parseEnhancedAnalysis) || [];
    } catch (error) {
      console.error('Error fetching enhanced analyses:', error);
      return [];
    }
  }

  private static parseEnhancedAnalysis(data: any): EnhancedEcgAnalysis {
    return {
      ...data,
      ecg_data: safeJsonParse(data.ecg_data, {}),
      preprocessed_signals: safeJsonParse(data.preprocessed_signals, {}),
      r_peaks_detected: safeJsonParse(data.r_peaks_detected, []),
      noise_characteristics: safeJsonParse(data.noise_characteristics, {}),
      learned_embeddings: safeJsonParse(data.learned_embeddings, {}),
      auxiliary_predictions: safeJsonParse(data.auxiliary_predictions, {}),
      arrhythmia_predictions: safeJsonParse(data.arrhythmia_predictions, {}),
      uncertainty_scores: safeJsonParse(data.uncertainty_scores, {}),
      calibrated_probabilities: safeJsonParse(data.calibrated_probabilities, {}),
      confidence_intervals: safeJsonParse(data.confidence_intervals, {}),
      explainability_maps: safeJsonParse(data.explainability_maps, {}),
      feature_importance: safeJsonParse(data.feature_importance, {}),
      model_performance: safeJsonParse(data.model_performance, {})
    };
  }

  // ECG Image Analysis Methods
  static async uploadEcgImage(
    file: File,
    userId: string,
    imageType: '1-lead' | '12-lead'
  ): Promise<string | null> {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('ecg-uploads')
        .upload(fileName, file);
        
      if (uploadError) throw uploadError;
      
      const { data: signedUrlData, error: urlError } = await supabase.storage
        .from('ecg-uploads')
        .createSignedUrl(fileName, 3600); // 1 hour expiry for HIPAA/PDPA compliance
        
      if (urlError || !signedUrlData?.signedUrl) {
        console.error('Error creating signed URL for ECG upload:', urlError);
        return null;
      }
        
      return signedUrlData.signedUrl;
    } catch (error) {
      console.error('Error uploading ECG image:', error);
      return null;
    }
  }

  static async createImageAnalysis(
    analysis: Omit<EcgImageAnalysis, 'id' | 'created_at' | 'updated_at'>
  ): Promise<EcgImageAnalysis | null> {
    try {
      const { data, error } = await supabase
        .from('ecg_image_analyses')
        .insert({
          ...analysis,
          ai_results: analysis.ai_results as any,
          detected_rhythms: analysis.detected_rhythms as any,
          abnormalities: analysis.abnormalities as any,
          measurements: analysis.measurements as any,
          recommendations: analysis.recommendations as any
        })
        .select()
        .single();

      if (error) throw error;
      return this.parseImageAnalysis(data);
    } catch (error) {
      console.error('Error creating image analysis:', error);
      return null;
    }
  }

  static async getImageAnalyses(userId: string): Promise<EcgImageAnalysis[]> {
    try {
      const { data, error } = await supabase
        .from('ecg_image_analyses')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data?.map(this.parseImageAnalysis) || [];
    } catch (error) {
      console.error('Error fetching image analyses:', error);
      return [];
    }
  }

  private static parseImageAnalysis(data: any): EcgImageAnalysis {
    return {
      ...data,
      ai_results: safeJsonParse(data.ai_results, {}),
      detected_rhythms: safeJsonParse(data.detected_rhythms, []),
      abnormalities: safeJsonParse(data.abnormalities, []),
      measurements: safeJsonParse(data.measurements, {}),
      recommendations: data.recommendations || []
    };
  }

  // ECG Live Feed Session Methods
  static async createLiveFeedSession(
    session: Omit<EcgLiveFeedSession, 'id' | 'created_at' | 'updated_at'>
  ): Promise<EcgLiveFeedSession | null> {
    try {
      const { data, error } = await supabase
        .from('ecg_live_feed_sessions')
        .insert({
          ...session,
          real_time_analysis: session.real_time_analysis as any,
          session_metadata: session.session_metadata as any
        })
        .select()
        .single();

      if (error) throw error;
      return this.parseLiveFeedSession(data);
    } catch (error) {
      console.error('Error creating live feed session:', error);
      return null;
    }
  }

  static async getLiveFeedSessions(userId: string): Promise<EcgLiveFeedSession[]> {
    try {
      const { data, error } = await supabase
        .from('ecg_live_feed_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data?.map(this.parseLiveFeedSession) || [];
    } catch (error) {
      console.error('Error fetching live feed sessions:', error);
      return [];
    }
  }

  private static parseLiveFeedSession(data: any): EcgLiveFeedSession {
    return {
      ...data,
      real_time_analysis: safeJsonParse(data.real_time_analysis, {}),
      session_metadata: safeJsonParse(data.session_metadata, {})
    };
  }
}
