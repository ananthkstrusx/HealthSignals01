-- AI Cardio-Biological Age Assessment Module
-- Tables for storing cardiac age, biological age assessments and ML training data

-- Table for storing cardio-biological age assessments
CREATE TABLE public.ai_cardio_bio_age_assessments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  
  -- Chronological age
  chronological_age NUMERIC NOT NULL,
  
  -- Predicted ages
  cardiac_age NUMERIC,
  biological_age NUMERIC,
  forecura_bio_age_index NUMERIC,
  
  -- Deltas from chronological
  cardiac_age_delta NUMERIC,
  biological_age_delta NUMERIC,
  
  -- Risk categorization
  risk_category TEXT CHECK (risk_category IN ('normal', 'mildly_accelerated', 'moderate', 'high')),
  
  -- Input data
  demographics JSONB DEFAULT '{}'::jsonb,
  vitals JSONB DEFAULT '{}'::jsonb,
  predicted_biomarkers JSONB DEFAULT '{}'::jsonb,
  clinical_history JSONB DEFAULT '{}'::jsonb,
  
  -- Signal data references
  rppg_signal_data JSONB,
  ecg_signal_data JSONB,
  
  -- Extracted features
  hrv_metrics JSONB DEFAULT '{}'::jsonb,
  ptt_metrics JSONB DEFAULT '{}'::jsonb,
  ppg_waveform_features JSONB DEFAULT '{}'::jsonb,
  ecg_morphology_features JSONB DEFAULT '{}'::jsonb,
  composite_features JSONB DEFAULT '{}'::jsonb,
  
  -- Model outputs
  cardiac_age_confidence NUMERIC,
  biological_age_confidence NUMERIC,
  aleatoric_uncertainty NUMERIC,
  epistemic_uncertainty NUMERIC,
  
  -- Explainability
  shap_values JSONB DEFAULT '{}'::jsonb,
  feature_importance JSONB DEFAULT '{}'::jsonb,
  top_contributors JSONB DEFAULT '[]'::jsonb,
  
  -- Clinical recommendations
  recommendations JSONB DEFAULT '[]'::jsonb,
  follow_up_actions JSONB DEFAULT '[]'::jsonb,
  clinician_notes TEXT,
  
  -- Model metadata
  cardiac_model_version TEXT DEFAULT 'v1.0',
  bio_model_version TEXT DEFAULT 'v1.0',
  processing_metadata JSONB DEFAULT '{}'::jsonb,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table for ML training data (cardiac age)
CREATE TABLE public.cardio_age_ml_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  
  -- Training sample metadata
  sample_id TEXT NOT NULL UNIQUE,
  data_source TEXT CHECK (data_source IN ('real', 'synthetic', 'augmented')),
  quality_score NUMERIC CHECK (quality_score >= 0 AND quality_score <= 1),
  
  -- Ground truth
  chronological_age NUMERIC NOT NULL,
  reference_cardiac_age NUMERIC,
  reference_method TEXT,
  
  -- Input features
  demographics JSONB DEFAULT '{}'::jsonb,
  vitals JSONB DEFAULT '{}'::jsonb,
  biomarkers JSONB DEFAULT '{}'::jsonb,
  
  -- Processed signals
  rppg_signal JSONB,
  ecg_signal JSONB,
  signal_quality_metrics JSONB DEFAULT '{}'::jsonb,
  
  -- Extracted features
  hrv_features JSONB DEFAULT '{}'::jsonb,
  ppg_features JSONB DEFAULT '{}'::jsonb,
  ecg_features JSONB DEFAULT '{}'::jsonb,
  tabular_features JSONB DEFAULT '{}'::jsonb,
  
  -- Data splits
  dataset_split TEXT CHECK (dataset_split IN ('train', 'validation', 'test', 'holdout')),
  fold_number INTEGER,
  
  -- Annotations
  clinical_annotations JSONB DEFAULT '{}'::jsonb,
  quality_flags JSONB DEFAULT '{}'::jsonb,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table for biological age ML training data
CREATE TABLE public.bio_age_ml_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  
  -- Training sample metadata
  sample_id TEXT NOT NULL UNIQUE,
  data_source TEXT CHECK (data_source IN ('real', 'synthetic', 'augmented')),
  quality_score NUMERIC CHECK (quality_score >= 0 AND quality_score <= 1),
  
  -- Ground truth
  chronological_age NUMERIC NOT NULL,
  reference_biological_age NUMERIC,
  reference_method TEXT,
  
  -- Input features
  demographics JSONB DEFAULT '{}'::jsonb,
  biomarkers JSONB DEFAULT '{}'::jsonb,
  vitals JSONB DEFAULT '{}'::jsonb,
  clinical_markers JSONB DEFAULT '{}'::jsonb,
  lifestyle_factors JSONB DEFAULT '{}'::jsonb,
  
  -- Composite features
  engineered_features JSONB DEFAULT '{}'::jsonb,
  interaction_features JSONB DEFAULT '{}'::jsonb,
  
  -- Data splits
  dataset_split TEXT CHECK (dataset_split IN ('train', 'validation', 'test', 'holdout')),
  fold_number INTEGER,
  
  -- Annotations
  clinical_annotations JSONB DEFAULT '{}'::jsonb,
  quality_flags JSONB DEFAULT '{}'::jsonb,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table for model training sessions
CREATE TABLE public.cardio_bio_age_training_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  
  session_name TEXT NOT NULL,
  model_type TEXT CHECK (model_type IN ('cardiac_age', 'biological_age', 'ensemble')),
  
  -- Training configuration
  architecture TEXT,
  hyperparameters JSONB DEFAULT '{}'::jsonb,
  training_config JSONB DEFAULT '{}'::jsonb,
  
  -- Training progress
  status TEXT CHECK (status IN ('pending', 'running', 'completed', 'failed')) DEFAULT 'pending',
  current_epoch INTEGER DEFAULT 0,
  total_epochs INTEGER,
  training_progress NUMERIC DEFAULT 0,
  
  -- Performance metrics
  training_metrics JSONB DEFAULT '{}'::jsonb,
  validation_metrics JSONB DEFAULT '{}'::jsonb,
  test_metrics JSONB DEFAULT '{}'::jsonb,
  
  -- Best model info
  best_mae NUMERIC,
  best_rmse NUMERIC,
  best_r_squared NUMERIC,
  model_artifacts JSONB DEFAULT '{}'::jsonb,
  
  -- Fairness & calibration
  fairness_metrics JSONB DEFAULT '{}'::jsonb,
  calibration_metrics JSONB DEFAULT '{}'::jsonb,
  subgroup_performance JSONB DEFAULT '{}'::jsonb,
  
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table for clinical validation data
CREATE TABLE public.cardio_bio_age_validation_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  
  -- Patient demographics
  age NUMERIC NOT NULL,
  sex TEXT,
  ethnicity TEXT,
  
  -- Predicted values
  predicted_cardiac_age NUMERIC,
  predicted_biological_age NUMERIC,
  
  -- Gold standard measurements
  pwv_measurement NUMERIC,
  echocardiography_data JSONB,
  reference_cardiac_age NUMERIC,
  reference_biological_age NUMERIC,
  
  -- Clinical context
  comorbidities JSONB DEFAULT '[]'::jsonb,
  medications JSONB DEFAULT '[]'::jsonb,
  
  -- Validation results
  mae_cardiac NUMERIC,
  mae_biological NUMERIC,
  bland_altman_stats JSONB DEFAULT '{}'::jsonb,
  
  -- Study metadata
  study_id TEXT,
  site TEXT,
  clinician_id UUID,
  validation_notes TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX idx_cardio_bio_age_user_id ON public.ai_cardio_bio_age_assessments(user_id);
CREATE INDEX idx_cardio_bio_age_created_at ON public.ai_cardio_bio_age_assessments(created_at);
CREATE INDEX idx_cardio_bio_age_risk_category ON public.ai_cardio_bio_age_assessments(risk_category);

CREATE INDEX idx_cardio_training_user_id ON public.cardio_age_ml_training_data(user_id);
CREATE INDEX idx_cardio_training_split ON public.cardio_age_ml_training_data(dataset_split);
CREATE INDEX idx_cardio_training_source ON public.cardio_age_ml_training_data(data_source);

CREATE INDEX idx_bio_training_user_id ON public.bio_age_ml_training_data(user_id);
CREATE INDEX idx_bio_training_split ON public.bio_age_ml_training_data(dataset_split);

CREATE INDEX idx_training_sessions_user ON public.cardio_bio_age_training_sessions(user_id);
CREATE INDEX idx_training_sessions_status ON public.cardio_bio_age_training_sessions(status);

-- Enable RLS
ALTER TABLE public.ai_cardio_bio_age_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cardio_age_ml_training_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bio_age_ml_training_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cardio_bio_age_training_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cardio_bio_age_validation_data ENABLE ROW LEVEL SECURITY;

-- RLS Policies for assessments
CREATE POLICY "Users can view their own assessments"
  ON public.ai_cardio_bio_age_assessments FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own assessments"
  ON public.ai_cardio_bio_age_assessments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own assessments"
  ON public.ai_cardio_bio_age_assessments FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Medical team can view with consent"
  ON public.ai_cardio_bio_age_assessments FOR SELECT
  USING (
    can_access_patient_data(user_id)
  );

-- RLS Policies for training data
CREATE POLICY "ML researchers can manage cardiac training data"
  ON public.cardio_age_ml_training_data FOR ALL
  USING (auth.uid() = user_id AND has_ml_access(auth.uid()));

CREATE POLICY "ML researchers can manage bio training data"
  ON public.bio_age_ml_training_data FOR ALL
  USING (auth.uid() = user_id AND has_ml_access(auth.uid()));

CREATE POLICY "ML researchers can manage training sessions"
  ON public.cardio_bio_age_training_sessions FOR ALL
  USING (auth.uid() = user_id AND has_ml_access(auth.uid()));

-- RLS Policies for validation data
CREATE POLICY "Clinicians can manage validation data"
  ON public.cardio_bio_age_validation_data FOR ALL
  USING (is_medical_professional() OR is_admin_or_super_user());

-- Trigger for updated_at
CREATE TRIGGER update_cardio_bio_age_assessments_updated_at
  BEFORE UPDATE ON public.ai_cardio_bio_age_assessments
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_cardio_training_data_updated_at
  BEFORE UPDATE ON public.cardio_age_ml_training_data
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_bio_training_data_updated_at
  BEFORE UPDATE ON public.bio_age_ml_training_data
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_training_sessions_updated_at
  BEFORE UPDATE ON public.cardio_bio_age_training_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_validation_data_updated_at
  BEFORE UPDATE ON public.cardio_bio_age_validation_data
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();