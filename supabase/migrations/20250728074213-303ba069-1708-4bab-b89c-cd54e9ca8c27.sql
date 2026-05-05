
-- Create table for SkinGPT LLM fine-tuning sessions
CREATE TABLE public.skingpt_llm_finetuning_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_name TEXT NOT NULL,
  model_name TEXT NOT NULL DEFAULT 'SkinGPT-v1',
  model_type TEXT NOT NULL DEFAULT 'dermatology_llm',
  training_config JSONB NOT NULL DEFAULT '{}',
  dataset_size INTEGER NOT NULL DEFAULT 0,
  total_epochs INTEGER NOT NULL DEFAULT 10,
  current_epoch INTEGER NOT NULL DEFAULT 0,
  training_status TEXT NOT NULL DEFAULT 'pending',
  training_progress NUMERIC NOT NULL DEFAULT 0,
  training_loss NUMERIC NULL,
  validation_loss NUMERIC NULL,
  accuracy NUMERIC NULL,
  learning_rate NUMERIC NOT NULL DEFAULT 0.001,
  batch_size INTEGER NOT NULL DEFAULT 8,
  metrics_history JSONB NOT NULL DEFAULT '[]',
  model_artifacts JSONB NOT NULL DEFAULT '{}',
  deployment_config JSONB NOT NULL DEFAULT '{}',
  error_details TEXT NULL,
  started_at TIMESTAMP WITH TIME ZONE NULL,
  completed_at TIMESTAMP WITH TIME ZONE NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for SkinGPT training data
CREATE TABLE public.skingpt_llm_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES skingpt_llm_finetuning_sessions(id) ON DELETE CASCADE,
  data_type TEXT NOT NULL DEFAULT 'dermatology_case',
  image_data JSONB NOT NULL DEFAULT '{}',
  clinical_context JSONB NOT NULL DEFAULT '{}',
  instruction_text TEXT NULL,
  target_diagnosis TEXT NULL,
  differential_diagnoses JSONB NOT NULL DEFAULT '[]',
  severity_assessment JSONB NOT NULL DEFAULT '{}',
  cultural_context TEXT NULL,
  skin_tone_fitzpatrick TEXT NULL,
  patient_demographics JSONB NOT NULL DEFAULT '{}',
  gracelink_narrative TEXT NULL,
  compliance_tags JSONB NOT NULL DEFAULT '[]',
  quality_score NUMERIC NOT NULL DEFAULT 0.8,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for SkinGPT inference results
CREATE TABLE public.skingpt_inference_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  dermatology_analysis_id UUID NULL REFERENCES ai_dermatology_analyses(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  segmentation_results JSONB NOT NULL DEFAULT '{}',
  skingpt_inference JSONB NOT NULL DEFAULT '{}',
  differential_diagnosis JSONB NOT NULL DEFAULT '[]',
  severity_probability JSONB NOT NULL DEFAULT '{}',
  gracelink_narrative TEXT NULL,
  cultural_adaptation JSONB NOT NULL DEFAULT '{}',
  kin_engagement_data JSONB NOT NULL DEFAULT '{}',
  compliance_metadata JSONB NOT NULL DEFAULT '{}',
  clinician_insights JSONB NOT NULL DEFAULT '{}',
  model_version TEXT NOT NULL DEFAULT 'SkinGPT-v1',
  confidence_score NUMERIC NULL,
  explainability_data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for clinician feedback and validation
CREATE TABLE public.skingpt_clinician_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  inference_id UUID NOT NULL REFERENCES skingpt_inference_results(id) ON DELETE CASCADE,
  clinician_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  validated_diagnosis TEXT NULL,
  feedback_corrections JSONB NOT NULL DEFAULT '{}',
  accuracy_rating INTEGER CHECK (accuracy_rating >= 1 AND accuracy_rating <= 5),
  feedback_notes TEXT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies for SkinGPT fine-tuning sessions
ALTER TABLE public.skingpt_llm_finetuning_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own SkinGPT sessions" 
  ON public.skingpt_llm_finetuning_sessions 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own SkinGPT sessions" 
  ON public.skingpt_llm_finetuning_sessions 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own SkinGPT sessions" 
  ON public.skingpt_llm_finetuning_sessions 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Add RLS policies for SkinGPT training data
ALTER TABLE public.skingpt_llm_training_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own SkinGPT training data" 
  ON public.skingpt_llm_training_data 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own SkinGPT training data" 
  ON public.skingpt_llm_training_data 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own SkinGPT training data" 
  ON public.skingpt_llm_training_data 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Add RLS policies for SkinGPT inference results
ALTER TABLE public.skingpt_inference_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own SkinGPT inference results" 
  ON public.skingpt_inference_results 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "System can create SkinGPT inference results" 
  ON public.skingpt_inference_results 
  FOR INSERT 
  WITH CHECK (true);

CREATE POLICY "System can update SkinGPT inference results" 
  ON public.skingpt_inference_results 
  FOR UPDATE 
  USING (true);

-- Add RLS policies for clinician feedback
ALTER TABLE public.skingpt_clinician_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clinicians can view feedback for their patients" 
  ON public.skingpt_clinician_feedback 
  FOR SELECT 
  USING (auth.uid() = clinician_id);

CREATE POLICY "Clinicians can create feedback" 
  ON public.skingpt_clinician_feedback 
  FOR INSERT 
  WITH CHECK (auth.uid() = clinician_id);

CREATE POLICY "Clinicians can update their own feedback" 
  ON public.skingpt_clinician_feedback 
  FOR UPDATE 
  USING (auth.uid() = clinician_id);

-- Add triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION public.update_skingpt_llm_finetuning_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_skingpt_llm_finetuning_sessions_updated_at
  BEFORE UPDATE ON public.skingpt_llm_finetuning_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_skingpt_llm_finetuning_sessions_updated_at();

CREATE OR REPLACE FUNCTION public.update_skingpt_llm_training_data_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_skingpt_llm_training_data_updated_at
  BEFORE UPDATE ON public.skingpt_llm_training_data
  FOR EACH ROW EXECUTE FUNCTION public.update_skingpt_llm_training_data_updated_at();

CREATE OR REPLACE FUNCTION public.update_skingpt_inference_results_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_skingpt_inference_results_updated_at
  BEFORE UPDATE ON public.skingpt_inference_results
  FOR EACH ROW EXECUTE FUNCTION public.update_skingpt_inference_results_updated_at();

CREATE OR REPLACE FUNCTION public.update_skingpt_clinician_feedback_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_skingpt_clinician_feedback_updated_at
  BEFORE UPDATE ON public.skingpt_clinician_feedback
  FOR EACH ROW EXECUTE FUNCTION public.update_skingpt_clinician_feedback_updated_at();
