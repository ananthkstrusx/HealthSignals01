
-- Update reference values for CLI in neuropsych_index_reference_ranges
UPDATE public.neuropsych_index_reference_ranges
SET
  normal_min = 0.8,
  normal_max = 1.5,
  abnormal_threshold = 1.5,
  evaluation_direction = '>',
  reference_model = 'NASA-TLX, Cognitive Load Theory',
  unit = NULL,
  updated_at = now()
WHERE index_key = 'CLI';

-- Update reference values for ESI in neuropsych_index_reference_ranges
UPDATE public.neuropsych_index_reference_ranges
SET
  normal_min = 50.0,
  normal_max = 150.0,
  abnormal_threshold = 150.0,
  evaluation_direction = '>',
  reference_model = 'Russell''s Circumplex Model, PANAS',
  unit = NULL,
  updated_at = now()
WHERE index_key = 'ESI';

-- Create table for enhanced neuropsychiatric speech analysis
CREATE TABLE IF NOT EXISTS public.neuropsych_speech_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID,
  audio_file_path TEXT,
  audio_duration NUMERIC,
  
  -- Prosodic Features
  pitch_mean NUMERIC,
  pitch_variance NUMERIC,
  pitch_range NUMERIC,
  intensity_mean NUMERIC,
  intensity_variance NUMERIC,
  pause_count INTEGER,
  pause_duration_total NUMERIC,
  speech_rate NUMERIC,
  
  -- Emotional Tone Analysis
  emotional_valence NUMERIC, -- -1 to 1 scale
  emotional_arousal NUMERIC, -- 0 to 1 scale
  emotional_dominance NUMERIC, -- 0 to 1 scale
  
  -- Linguistic Markers
  linguistic_markers JSONB DEFAULT '{}',
  depressive_markers JSONB DEFAULT '{}',
  anxiety_markers JSONB DEFAULT '{}',
  
  -- Model Analysis
  pytorch_model_output JSONB DEFAULT '{}',
  attention_weights JSONB DEFAULT '{}',
  feature_importance JSONB DEFAULT '{}',
  model_confidence NUMERIC,
  
  -- Fairness & Bias Analysis
  dialect_assessment JSONB DEFAULT '{}',
  accent_analysis JSONB DEFAULT '{}',
  bias_mitigation_applied BOOLEAN DEFAULT false,
  fairness_score NUMERIC,
  
  -- Temporal Analysis
  session_comparison JSONB DEFAULT '{}',
  progression_indicators JSONB DEFAULT '{}',
  
  -- Fusion Analysis
  fusion_weights JSONB DEFAULT '{}',
  unique_contribution_score NUMERIC,
  
  -- Clinical Translation
  clinical_interpretation TEXT,
  annotated_excerpts JSONB DEFAULT '[]',
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.neuropsych_speech_analysis ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own speech analysis"
  ON public.neuropsych_speech_analysis
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own speech analysis"
  ON public.neuropsych_speech_analysis
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Medical team can view all speech analysis"
  ON public.neuropsych_speech_analysis
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('org_admin', 'super_user')
    )
  );

-- Create table for synthetic neuropsych training data
CREATE TABLE IF NOT EXISTS public.synthetic_neuropsych_training_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  data_type TEXT NOT NULL DEFAULT 'synthetic_neuropsych',
  
  -- Synthetic Demographics
  synthetic_age INTEGER,
  synthetic_gender TEXT,
  synthetic_ethnicity TEXT,
  synthetic_medical_history JSONB DEFAULT '{}',
  
  -- Synthetic Multimodal Data
  synthetic_eeg_data JSONB DEFAULT '{}',
  synthetic_ecg_data JSONB DEFAULT '{}',
  synthetic_speech_data JSONB DEFAULT '{}',
  synthetic_facial_data JSONB DEFAULT '{}',
  synthetic_biomarkers JSONB DEFAULT '{}',
  
  -- Ground Truth Labels
  ground_truth_depression_score NUMERIC,
  ground_truth_anxiety_score NUMERIC,
  ground_truth_cognitive_load NUMERIC,
  ground_truth_risk_level TEXT,
  
  -- Training Metadata
  generation_algorithm TEXT,
  validation_split TEXT DEFAULT 'train',
  quality_score NUMERIC,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS for synthetic data
ALTER TABLE public.synthetic_neuropsych_training_data ENABLE ROW LEVEL SECURITY;

-- Only super users can access synthetic training data
CREATE POLICY "Super users can manage synthetic training data"
  ON public.synthetic_neuropsych_training_data
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'super_user'
    )
  );

-- Create table for patient cognitive profiles (personalized profiling)
CREATE TABLE IF NOT EXISTS public.patient_cognitive_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL,
  
  -- Multimodal Features
  eeg_features JSONB DEFAULT '{}',
  hrv_features JSONB DEFAULT '{}',
  speech_features JSONB DEFAULT '{}',
  biomarker_features JSONB DEFAULT '{}',
  
  -- Cognitive Profile
  cognitive_profile JSONB DEFAULT '{}',
  calibration_vector JSONB DEFAULT '{}',
  
  -- Bias Mitigation
  demographic_calibration JSONB DEFAULT '{}',
  fairness_metrics JSONB DEFAULT '{}',
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  UNIQUE(patient_id)
);

-- Enable RLS
ALTER TABLE public.patient_cognitive_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients can view their cognitive profile"
  ON public.patient_cognitive_profiles
  FOR SELECT
  USING (auth.uid() = patient_id::uuid);

CREATE POLICY "Medical team can view all cognitive profiles"
  ON public.patient_cognitive_profiles
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('org_admin', 'super_user')
    )
  );

-- Update triggers
CREATE OR REPLACE FUNCTION public.update_neuropsych_speech_analysis_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_neuropsych_speech_analysis
  BEFORE UPDATE ON public.neuropsych_speech_analysis
  FOR EACH ROW
  EXECUTE FUNCTION public.update_neuropsych_speech_analysis_updated_at();

CREATE OR REPLACE FUNCTION public.update_synthetic_neuropsych_training_data_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_synthetic_neuropsych_training_data
  BEFORE UPDATE ON public.synthetic_neuropsych_training_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_synthetic_neuropsych_training_data_updated_at();

CREATE OR REPLACE FUNCTION public.update_patient_cognitive_profiles_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_patient_cognitive_profiles
  BEFORE UPDATE ON public.patient_cognitive_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_patient_cognitive_profiles_updated_at();
