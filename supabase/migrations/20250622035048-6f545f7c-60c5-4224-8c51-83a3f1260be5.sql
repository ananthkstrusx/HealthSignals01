
-- Create table for ECG ML training configurations
CREATE TABLE public.ecg_ml_training_configs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  config_name TEXT NOT NULL,
  model_type TEXT NOT NULL DEFAULT 'CNN-LSTM',
  training_parameters JSONB NOT NULL DEFAULT '{}',
  dataset_config JSONB NOT NULL DEFAULT '{}',
  training_status TEXT NOT NULL DEFAULT 'not_started',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for ML training sessions
CREATE TABLE public.ecg_ml_training_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  config_id UUID REFERENCES public.ecg_ml_training_configs(id),
  session_name TEXT NOT NULL,
  model_architecture JSONB NOT NULL DEFAULT '{}',
  training_data_stats JSONB NOT NULL DEFAULT '{}',
  training_metrics JSONB NOT NULL DEFAULT '{}',
  validation_metrics JSONB NOT NULL DEFAULT '{}',
  training_progress INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'initializing',
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for model evaluation results
CREATE TABLE public.ecg_model_evaluations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  training_session_id UUID REFERENCES public.ecg_ml_training_sessions(id),
  model_name TEXT NOT NULL,
  evaluation_metrics JSONB NOT NULL DEFAULT '{}',
  confusion_matrix JSONB,
  feature_importance JSONB,
  model_artifacts JSONB NOT NULL DEFAULT '{}',
  deployment_ready BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies
ALTER TABLE public.ecg_ml_training_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_ml_training_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_model_evaluations ENABLE ROW LEVEL SECURITY;

-- Policies for ecg_ml_training_configs
CREATE POLICY "Users can view their own ML training configs" 
  ON public.ecg_ml_training_configs 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own ML training configs" 
  ON public.ecg_ml_training_configs 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ML training configs" 
  ON public.ecg_ml_training_configs 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own ML training configs" 
  ON public.ecg_ml_training_configs 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Policies for ecg_ml_training_sessions
CREATE POLICY "Users can view their own ML training sessions" 
  ON public.ecg_ml_training_sessions 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own ML training sessions" 
  ON public.ecg_ml_training_sessions 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ML training sessions" 
  ON public.ecg_ml_training_sessions 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Policies for ecg_model_evaluations
CREATE POLICY "Users can view their own model evaluations" 
  ON public.ecg_model_evaluations 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own model evaluations" 
  ON public.ecg_model_evaluations 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own model evaluations" 
  ON public.ecg_model_evaluations 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Add update triggers
CREATE OR REPLACE FUNCTION public.update_ecg_ml_training_configs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ecg_ml_training_configs_updated_at
  BEFORE UPDATE ON public.ecg_ml_training_configs
  FOR EACH ROW EXECUTE FUNCTION public.update_ecg_ml_training_configs_updated_at();

CREATE OR REPLACE FUNCTION public.update_ecg_ml_training_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ecg_ml_training_sessions_updated_at
  BEFORE UPDATE ON public.ecg_ml_training_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_ecg_ml_training_sessions_updated_at();

CREATE OR REPLACE FUNCTION public.update_ecg_model_evaluations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ecg_model_evaluations_updated_at
  BEFORE UPDATE ON public.ecg_model_evaluations
  FOR EACH ROW EXECUTE FUNCTION public.update_ecg_model_evaluations_updated_at();
