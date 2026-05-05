
-- Create table for synthetic biomarker training data
CREATE TABLE public.synthetic_biomarker_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  fitzpatrick_scale TEXT NOT NULL CHECK (fitzpatrick_scale IN ('I', 'II', 'III', 'IV', 'V', 'VI')),
  age INTEGER NOT NULL CHECK (age >= 18 AND age <= 82),
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female', 'other')),
  ethnicity TEXT NOT NULL,
  synthetic_biomarkers JSONB NOT NULL DEFAULT '{}',
  synthetic_vitals JSONB NOT NULL DEFAULT '{}',
  rppg_signals JSONB NOT NULL DEFAULT '{}',
  pytorch_features JSONB NOT NULL DEFAULT '{}',
  training_metadata JSONB NOT NULL DEFAULT '{}',
  generated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for real-world validation data
CREATE TABLE public.real_world_validation_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  study_id TEXT NOT NULL,
  participant_id TEXT NOT NULL,
  fitzpatrick_scale TEXT CHECK (fitzpatrick_scale IN ('I', 'II', 'III', 'IV', 'V', 'VI')),
  age INTEGER CHECK (age >= 18 AND age <= 82),
  gender TEXT CHECK (gender IN ('male', 'female', 'other')),
  ethnicity TEXT,
  measured_biomarkers JSONB NOT NULL DEFAULT '{}',
  measured_vitals JSONB NOT NULL DEFAULT '{}',
  ground_truth_values JSONB NOT NULL DEFAULT '{}',
  clinical_context JSONB NOT NULL DEFAULT '{}',
  regulatory_metadata JSONB NOT NULL DEFAULT '{}',
  validation_status TEXT NOT NULL DEFAULT 'pending' CHECK (validation_status IN ('pending', 'validated', 'rejected')),
  collected_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for ML training sessions
CREATE TABLE public.biomarker_ml_training_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  session_name TEXT NOT NULL,
  model_type TEXT NOT NULL DEFAULT 'pytorch_rppg',
  training_data_count INTEGER NOT NULL DEFAULT 0,
  fitzpatrick_distribution JSONB NOT NULL DEFAULT '{}',
  age_distribution JSONB NOT NULL DEFAULT '{}',
  gender_distribution JSONB NOT NULL DEFAULT '{}',
  ethnicity_distribution JSONB NOT NULL DEFAULT '{}',
  model_architecture JSONB NOT NULL DEFAULT '{}',
  training_parameters JSONB NOT NULL DEFAULT '{}',
  performance_metrics JSONB NOT NULL DEFAULT '{}',
  model_artifacts JSONB NOT NULL DEFAULT '{}',
  training_status TEXT NOT NULL DEFAULT 'initialized' CHECK (training_status IN ('initialized', 'training', 'completed', 'failed')),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies
ALTER TABLE public.synthetic_biomarker_training_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.real_world_validation_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biomarker_ml_training_sessions ENABLE ROW LEVEL SECURITY;

-- RLS policies for synthetic training data (super users only)
CREATE POLICY "Super users can manage synthetic training data" 
  ON public.synthetic_biomarker_training_data 
  FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'super_user'
    )
  );

-- RLS policies for real-world validation data (super users only)
CREATE POLICY "Super users can manage validation data" 
  ON public.real_world_validation_data 
  FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'super_user'
    )
  );

-- RLS policies for ML training sessions (super users only)
CREATE POLICY "Super users can manage ML training sessions" 
  ON public.biomarker_ml_training_sessions 
  FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'super_user'
    )
  );

-- Add updated_at triggers
CREATE OR REPLACE FUNCTION public.update_synthetic_biomarker_training_data_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_synthetic_biomarker_training_data_updated_at
  BEFORE UPDATE ON public.synthetic_biomarker_training_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_synthetic_biomarker_training_data_updated_at();

CREATE OR REPLACE FUNCTION public.update_real_world_validation_data_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_real_world_validation_data_updated_at
  BEFORE UPDATE ON public.real_world_validation_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_real_world_validation_data_updated_at();

CREATE OR REPLACE FUNCTION public.update_biomarker_ml_training_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_biomarker_ml_training_sessions_updated_at
  BEFORE UPDATE ON public.biomarker_ml_training_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_biomarker_ml_training_sessions_updated_at();
