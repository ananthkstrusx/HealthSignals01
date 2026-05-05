-- Drop existing tables and recreate with enhanced functionality
DROP TABLE IF EXISTS public.ml_biomarker_optimization_sessions CASCADE;
DROP TABLE IF EXISTS public.ml_biomarker_optimization_results CASCADE;
DROP TABLE IF EXISTS public.ml_model_weights CASCADE;

-- Main optimization sessions table
CREATE TABLE public.ml_biomarker_optimization_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  optimization_configs JSONB NOT NULL,
  target_specificity NUMERIC DEFAULT 95.0,
  target_sensitivity NUMERIC DEFAULT 95.0,
  status TEXT NOT NULL DEFAULT 'initializing' CHECK (status IN ('initializing', 'training', 'completed', 'failed')),
  optimization_results JSONB,
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Individual biomarker optimization results
CREATE TABLE public.ml_biomarker_optimization_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.ml_biomarker_optimization_sessions(id) ON DELETE CASCADE,
  biomarker TEXT NOT NULL,
  optimization_config JSONB NOT NULL,
  optimization_result JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Optimized model weights for production use
CREATE TABLE public.ml_model_weights (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  biomarker TEXT NOT NULL,
  model_weights JSONB NOT NULL,
  specificity NUMERIC NOT NULL,
  sensitivity NUMERIC NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT false,
  demographic_weights JSONB NOT NULL DEFAULT '{}',
  extreme_value_thresholds JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(biomarker, is_active)
);

-- Enhanced biomarker alerts for extreme values
CREATE TABLE public.biomarker_extreme_alerts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  biomarker_type TEXT NOT NULL,
  measured_value NUMERIC NOT NULL,
  reference_min NUMERIC,
  reference_max NUMERIC,
  alert_severity TEXT NOT NULL CHECK (alert_severity IN ('critical', 'severe', 'moderate', 'mild')),
  demographic_context JSONB NOT NULL DEFAULT '{}',
  clinical_recommendations JSONB NOT NULL DEFAULT '[]',
  follow_up_required BOOLEAN NOT NULL DEFAULT true,
  alert_triggered_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  acknowledged_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enhanced synthetic training data for extreme values
CREATE TABLE public.synthetic_extreme_biomarker_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  fitzpatrick_type TEXT NOT NULL CHECK (fitzpatrick_type IN ('I', 'II', 'III', 'IV', 'V', 'VI')),
  age_group TEXT NOT NULL CHECK (age_group IN ('18-25', '26-35', '36-45', '46-55', '56-65', '66-75', '76+')),
  ethnicity TEXT NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female', 'other')),
  hemoglobin_value NUMERIC,
  hba1c_value NUMERIC,
  od_values JSONB NOT NULL DEFAULT '{}',
  synthetic_metadata JSONB NOT NULL DEFAULT '{}',
  is_extreme_case BOOLEAN NOT NULL DEFAULT false,
  pathological_context JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.ml_biomarker_optimization_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ml_biomarker_optimization_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ml_model_weights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biomarker_extreme_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.synthetic_extreme_biomarker_data ENABLE ROW LEVEL SECURITY;

-- Create policies for optimization sessions
CREATE POLICY "Users can view their own optimization sessions" 
ON public.ml_biomarker_optimization_sessions 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own optimization sessions" 
ON public.ml_biomarker_optimization_sessions 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own optimization sessions" 
ON public.ml_biomarker_optimization_sessions 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create policies for optimization results
CREATE POLICY "Users can view their optimization results" 
ON public.ml_biomarker_optimization_results 
FOR SELECT 
USING (auth.uid() = (SELECT user_id FROM public.ml_biomarker_optimization_sessions WHERE id = session_id));

CREATE POLICY "Users can create optimization results" 
ON public.ml_biomarker_optimization_results 
FOR INSERT 
WITH CHECK (auth.uid() = (SELECT user_id FROM public.ml_biomarker_optimization_sessions WHERE id = session_id));

-- Create policies for model weights
CREATE POLICY "All users can view active model weights" 
ON public.ml_model_weights 
FOR SELECT 
USING (is_active = true);

CREATE POLICY "Admins can manage model weights" 
ON public.ml_model_weights 
FOR ALL 
USING (public.is_admin_or_super_user());

-- Create policies for extreme alerts
CREATE POLICY "Users can view their own extreme alerts" 
ON public.biomarker_extreme_alerts 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own extreme alerts" 
ON public.biomarker_extreme_alerts 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own extreme alerts" 
ON public.biomarker_extreme_alerts 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create policies for synthetic extreme data
CREATE POLICY "Users can view their synthetic extreme data" 
ON public.synthetic_extreme_biomarker_data 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create synthetic extreme data" 
ON public.synthetic_extreme_biomarker_data 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Create triggers for updated_at
CREATE OR REPLACE FUNCTION public.update_ml_optimization_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_ml_biomarker_optimization_sessions_updated_at
  BEFORE UPDATE ON public.ml_biomarker_optimization_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_ml_optimization_updated_at();

CREATE TRIGGER update_ml_biomarker_optimization_results_updated_at
  BEFORE UPDATE ON public.ml_biomarker_optimization_results
  FOR EACH ROW
  EXECUTE FUNCTION public.update_ml_optimization_updated_at();

CREATE TRIGGER update_ml_model_weights_updated_at
  BEFORE UPDATE ON public.ml_model_weights
  FOR EACH ROW
  EXECUTE FUNCTION public.update_ml_optimization_updated_at();

CREATE TRIGGER update_biomarker_extreme_alerts_updated_at
  BEFORE UPDATE ON public.biomarker_extreme_alerts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_ml_optimization_updated_at();

CREATE TRIGGER update_synthetic_extreme_biomarker_data_updated_at
  BEFORE UPDATE ON public.synthetic_extreme_biomarker_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_ml_optimization_updated_at();