
-- Create table for ECG preprocessing configurations
CREATE TABLE IF NOT EXISTS public.ecg_preprocessing_configs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  config_name TEXT NOT NULL,
  signal_resampler_settings JSONB DEFAULT '{"target_frequency": 250, "method": "linear"}'::jsonb,
  r_peak_detector_type TEXT DEFAULT 'pan_tompkins',
  r_peak_settings JSONB DEFAULT '{"threshold": 0.6, "min_distance": 150}'::jsonb,
  denoising_settings JSONB DEFAULT '{"method": "biGRU", "noise_types": ["powerline", "baseline", "muscle"]}'::jsonb,
  spectro_temporal_settings JSONB DEFAULT '{"stft_window": 256, "wavelet_type": "db4", "fusion_method": "concat"}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for ECG representation learning models
CREATE TABLE IF NOT EXISTS public.ecg_representation_models (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  model_name TEXT NOT NULL,
  model_type TEXT DEFAULT 'contrastive_encoder',
  contrastive_settings JSONB DEFAULT '{"temperature": 0.07, "embedding_dim": 128}'::jsonb,
  auxiliary_tasks JSONB DEFAULT '["hrv_prediction", "signal_quality", "noise_level"]'::jsonb,
  dropedge_rate NUMERIC DEFAULT 0.1,
  training_metadata JSONB DEFAULT '{}'::jsonb,
  model_weights_path TEXT,
  performance_metrics JSONB DEFAULT '{}'::jsonb,
  is_deployed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for ECG classification configurations
CREATE TABLE IF NOT EXISTS public.ecg_classification_configs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  classifier_name TEXT NOT NULL,
  architecture_type TEXT DEFAULT 'conv_bilstm_hybrid',
  model_config JSONB DEFAULT '{"conv_layers": 3, "lstm_units": 64, "attention": true}'::jsonb,
  uncertainty_method TEXT DEFAULT 'monte_carlo_dropout',
  uncertainty_settings JSONB DEFAULT '{"dropout_rate": 0.2, "num_samples": 10}'::jsonb,
  calibration_settings JSONB DEFAULT '{"method": "temperature_scaling", "validation_split": 0.2}'::jsonb,
  class_weights JSONB DEFAULT '{"normal": 1.0, "atrial_fibrillation": 2.0, "ventricular": 3.0}'::jsonb,
  threshold_settings JSONB DEFAULT '{"confidence_threshold": 0.8, "alert_threshold": 0.9}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for ECG postprocessing and deployment settings
CREATE TABLE IF NOT EXISTS public.ecg_postprocessing_configs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  config_name TEXT NOT NULL,
  explainability_methods JSONB DEFAULT '["shap", "grad_cam", "attention_visualization"]'::jsonb,
  explainability_settings JSONB DEFAULT '{"background_samples": 100, "feature_importance": true}'::jsonb,
  onnx_quantization JSONB DEFAULT '{"enabled": true, "precision": "int8", "optimization_level": "all"}'::jsonb,
  edge_deployment_settings JSONB DEFAULT '{"target_devices": ["mobile", "wearable"], "max_model_size_mb": 50}'::jsonb,
  alerting_config JSONB DEFAULT '{"channels": ["email", "push"], "escalation_rules": []}'::jsonb,
  notification_thresholds JSONB DEFAULT '{"critical": 0.95, "high": 0.85, "medium": 0.7}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create enhanced ECG analysis results table
CREATE TABLE IF NOT EXISTS public.enhanced_ecg_analyses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  ecg_data JSONB NOT NULL,
  preprocessing_config_id UUID REFERENCES public.ecg_preprocessing_configs(id),
  representation_model_id UUID REFERENCES public.ecg_representation_models(id),
  classification_config_id UUID REFERENCES public.ecg_classification_configs(id),
  postprocessing_config_id UUID REFERENCES public.ecg_postprocessing_configs(id),
  
  -- Preprocessing results
  preprocessed_signals JSONB DEFAULT '{}'::jsonb,
  r_peaks_detected JSONB DEFAULT '[]'::jsonb,
  signal_quality_score NUMERIC,
  noise_characteristics JSONB DEFAULT '{}'::jsonb,
  
  -- Representation learning results
  learned_embeddings JSONB DEFAULT '{}'::jsonb,
  auxiliary_predictions JSONB DEFAULT '{}'::jsonb,
  
  -- Classification results
  arrhythmia_predictions JSONB DEFAULT '{}'::jsonb,
  uncertainty_scores JSONB DEFAULT '{}'::jsonb,
  calibrated_probabilities JSONB DEFAULT '{}'::jsonb,
  confidence_intervals JSONB DEFAULT '{}'::jsonb,
  
  -- Postprocessing results
  explainability_maps JSONB DEFAULT '{}'::jsonb,
  feature_importance JSONB DEFAULT '{}'::jsonb,
  alert_triggered BOOLEAN DEFAULT false,
  alert_severity TEXT,
  alert_message TEXT,
  
  -- Performance metrics
  processing_time_ms INTEGER,
  model_performance JSONB DEFAULT '{}'::jsonb,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_ecg_preprocessing_configs_user_id ON public.ecg_preprocessing_configs(user_id);
CREATE INDEX IF NOT EXISTS idx_ecg_representation_models_user_id ON public.ecg_representation_models(user_id);
CREATE INDEX IF NOT EXISTS idx_ecg_classification_configs_user_id ON public.ecg_classification_configs(user_id);
CREATE INDEX IF NOT EXISTS idx_ecg_postprocessing_configs_user_id ON public.ecg_postprocessing_configs(user_id);
CREATE INDEX IF NOT EXISTS idx_enhanced_ecg_analyses_user_id ON public.enhanced_ecg_analyses(user_id);
CREATE INDEX IF NOT EXISTS idx_enhanced_ecg_analyses_created_at ON public.enhanced_ecg_analyses(created_at);

-- Enable Row Level Security
ALTER TABLE public.ecg_preprocessing_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_representation_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_classification_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_postprocessing_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enhanced_ecg_analyses ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can view their own ECG preprocessing configs" ON public.ecg_preprocessing_configs;
DROP POLICY IF EXISTS "Users can insert their own ECG preprocessing configs" ON public.ecg_preprocessing_configs;
DROP POLICY IF EXISTS "Users can update their own ECG preprocessing configs" ON public.ecg_preprocessing_configs;

DROP POLICY IF EXISTS "Users can view their own ECG representation models" ON public.ecg_representation_models;
DROP POLICY IF EXISTS "Users can insert their own ECG representation models" ON public.ecg_representation_models;
DROP POLICY IF EXISTS "Users can update their own ECG representation models" ON public.ecg_representation_models;

DROP POLICY IF EXISTS "Users can view their own ECG classification configs" ON public.ecg_classification_configs;
DROP POLICY IF EXISTS "Users can insert their own ECG classification configs" ON public.ecg_classification_configs;
DROP POLICY IF EXISTS "Users can update their own ECG classification configs" ON public.ecg_classification_configs;

DROP POLICY IF EXISTS "Users can view their own ECG postprocessing configs" ON public.ecg_postprocessing_configs;
DROP POLICY IF EXISTS "Users can insert their own ECG postprocessing configs" ON public.ecg_postprocessing_configs;
DROP POLICY IF EXISTS "Users can update their own ECG postprocessing configs" ON public.ecg_postprocessing_configs;

DROP POLICY IF EXISTS "Users can view their own enhanced ECG analyses" ON public.enhanced_ecg_analyses;
DROP POLICY IF EXISTS "Users can insert their own enhanced ECG analyses" ON public.enhanced_ecg_analyses;
DROP POLICY IF EXISTS "Users can update their own enhanced ECG analyses" ON public.enhanced_ecg_analyses;

-- Create RLS policies for user access
CREATE POLICY "Users can view their own ECG preprocessing configs" 
  ON public.ecg_preprocessing_configs 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own ECG preprocessing configs" 
  ON public.ecg_preprocessing_configs 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ECG preprocessing configs" 
  ON public.ecg_preprocessing_configs 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own ECG representation models" 
  ON public.ecg_representation_models 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own ECG representation models" 
  ON public.ecg_representation_models 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ECG representation models" 
  ON public.ecg_representation_models 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own ECG classification configs" 
  ON public.ecg_classification_configs 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own ECG classification configs" 
  ON public.ecg_classification_configs 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ECG classification configs" 
  ON public.ecg_classification_configs 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own ECG postprocessing configs" 
  ON public.ecg_postprocessing_configs 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own ECG postprocessing configs" 
  ON public.ecg_postprocessing_configs 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ECG postprocessing configs" 
  ON public.ecg_postprocessing_configs 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own enhanced ECG analyses" 
  ON public.enhanced_ecg_analyses 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own enhanced ECG analyses" 
  ON public.enhanced_ecg_analyses 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own enhanced ECG analyses" 
  ON public.enhanced_ecg_analyses 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Create triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION public.update_ecg_preprocessing_configs_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_ecg_representation_models_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_ecg_classification_configs_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_ecg_postprocessing_configs_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_enhanced_ecg_analyses_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Create triggers
CREATE TRIGGER update_ecg_preprocessing_configs_updated_at
  BEFORE UPDATE ON public.ecg_preprocessing_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_ecg_preprocessing_configs_updated_at();

CREATE TRIGGER update_ecg_representation_models_updated_at
  BEFORE UPDATE ON public.ecg_representation_models
  FOR EACH ROW
  EXECUTE FUNCTION public.update_ecg_representation_models_updated_at();

CREATE TRIGGER update_ecg_classification_configs_updated_at
  BEFORE UPDATE ON public.ecg_classification_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_ecg_classification_configs_updated_at();

CREATE TRIGGER update_ecg_postprocessing_configs_updated_at
  BEFORE UPDATE ON public.ecg_postprocessing_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_ecg_postprocessing_configs_updated_at();

CREATE TRIGGER update_enhanced_ecg_analyses_updated_at
  BEFORE UPDATE ON public.enhanced_ecg_analyses
  FOR EACH ROW
  EXECUTE FUNCTION public.update_enhanced_ecg_analyses_updated_at();
