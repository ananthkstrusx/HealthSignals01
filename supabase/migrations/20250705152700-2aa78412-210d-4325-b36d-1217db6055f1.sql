
-- Create table for ECG ML training modules
CREATE TABLE public.ecg_ml_training_modules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  module_name TEXT NOT NULL,
  module_type TEXT NOT NULL, -- 'synthetic_generation', 'image_synthesis', 'multivariate_simulation', etc.
  prompt TEXT NOT NULL,
  modifiers JSONB NOT NULL DEFAULT '[]'::jsonb,
  output_type TEXT NOT NULL,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'inactive',
  enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for generated ECG training data
CREATE TABLE public.ecg_synthetic_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  module_id UUID REFERENCES public.ecg_ml_training_modules(id) ON DELETE CASCADE,
  generation_session_id UUID NOT NULL,
  data_type TEXT NOT NULL, -- 'time_series', 'image', 'time_series_bundle'
  synthetic_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  morphology_profile TEXT NOT NULL, -- 'normal', 'arrhythmic', 'ischemic'
  lead_configuration TEXT NOT NULL, -- '1-lead', '12-lead'
  quality_metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  fairness_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  generation_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies
ALTER TABLE public.ecg_ml_training_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_synthetic_training_data ENABLE ROW LEVEL SECURITY;

-- Policies for ecg_ml_training_modules
CREATE POLICY "Users can view their own ML training modules" 
  ON public.ecg_ml_training_modules 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own ML training modules" 
  ON public.ecg_ml_training_modules 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ML training modules" 
  ON public.ecg_ml_training_modules 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own ML training modules" 
  ON public.ecg_ml_training_modules 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Policies for ecg_synthetic_training_data
CREATE POLICY "Users can view their own synthetic training data" 
  ON public.ecg_synthetic_training_data 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own synthetic training data" 
  ON public.ecg_synthetic_training_data 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own synthetic training data" 
  ON public.ecg_synthetic_training_data 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own synthetic training data" 
  ON public.ecg_synthetic_training_data 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Add update triggers
CREATE TRIGGER update_ecg_ml_training_modules_updated_at
  BEFORE UPDATE ON public.ecg_ml_training_modules
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ecg_synthetic_training_data_updated_at
  BEFORE UPDATE ON public.ecg_synthetic_training_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
