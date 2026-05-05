
-- Create neuroimaging_data table for brain imaging and EEG data
CREATE TABLE public.neuroimaging_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  data_type TEXT NOT NULL CHECK (data_type IN ('eeg', 'fmri', 'pet', 'structural_mri', 'dti')),
  raw_data JSONB NOT NULL DEFAULT '{}',
  processed_data JSONB NOT NULL DEFAULT '{}',
  acquisition_parameters JSONB NOT NULL DEFAULT '{}',
  quality_metrics JSONB NOT NULL DEFAULT '{}',
  brain_regions JSONB NOT NULL DEFAULT '{}',
  frequency_bands JSONB NOT NULL DEFAULT '{}',
  connectivity_matrices JSONB NOT NULL DEFAULT '{}',
  acquisition_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  processing_pipeline TEXT,
  artifact_rejection JSONB DEFAULT '{}',
  spatial_resolution TEXT,
  temporal_resolution TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create brain_signature_validations table for mood prediction validation
CREATE TABLE public.brain_signature_validations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  neuroimaging_data_id UUID REFERENCES public.neuroimaging_data(id),
  predicted_mood_score NUMERIC NOT NULL,
  actual_mood_score NUMERIC,
  brain_signature_match NUMERIC NOT NULL,
  prediction_accuracy NUMERIC,
  key_brain_regions JSONB NOT NULL DEFAULT '{}',
  neural_correlates JSONB NOT NULL DEFAULT '{}',
  confidence_score NUMERIC NOT NULL,
  validation_method TEXT NOT NULL,
  ml_model_version TEXT NOT NULL DEFAULT 'pytorch_v1',
  feature_importance JSONB NOT NULL DEFAULT '{}',
  validation_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create ai_transparency_logs table for explainable AI
CREATE TABLE public.ai_transparency_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  assessment_id UUID,
  risk_assessment_id UUID,
  risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  explanation_type TEXT NOT NULL CHECK (explanation_type IN ('risk_flagging', 'mood_prediction', 'intervention_trigger', 'model_decision')),
  key_input_signals JSONB NOT NULL DEFAULT '{}',
  signal_contributions JSONB NOT NULL DEFAULT '{}',
  decision_pathway JSONB NOT NULL DEFAULT '{}',
  confidence_breakdown JSONB NOT NULL DEFAULT '{}',
  model_reasoning TEXT NOT NULL,
  intervention_rationale TEXT,
  alternative_scenarios JSONB DEFAULT '{}',
  human_interpretable_summary TEXT NOT NULL,
  technical_details JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create RLS policies for neuroimaging_data
ALTER TABLE public.neuroimaging_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own neuroimaging data" 
  ON public.neuroimaging_data 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own neuroimaging data" 
  ON public.neuroimaging_data 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own neuroimaging data" 
  ON public.neuroimaging_data 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Create RLS policies for brain_signature_validations
ALTER TABLE public.brain_signature_validations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own brain signature validations" 
  ON public.brain_signature_validations 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own brain signature validations" 
  ON public.brain_signature_validations 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own brain signature validations" 
  ON public.brain_signature_validations 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Create RLS policies for ai_transparency_logs
ALTER TABLE public.ai_transparency_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own AI transparency logs" 
  ON public.ai_transparency_logs 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own AI transparency logs" 
  ON public.ai_transparency_logs 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX idx_neuroimaging_data_user_id ON public.neuroimaging_data(user_id);
CREATE INDEX idx_neuroimaging_data_type ON public.neuroimaging_data(data_type);
CREATE INDEX idx_brain_signature_validations_user_id ON public.brain_signature_validations(user_id);
CREATE INDEX idx_ai_transparency_logs_user_id ON public.ai_transparency_logs(user_id);
CREATE INDEX idx_ai_transparency_logs_risk_level ON public.ai_transparency_logs(risk_level);

-- Create triggers for updated_at timestamps
CREATE TRIGGER update_neuroimaging_data_updated_at
  BEFORE UPDATE ON public.neuroimaging_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_brain_signature_validations_updated_at
  BEFORE UPDATE ON public.brain_signature_validations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ai_transparency_logs_updated_at
  BEFORE UPDATE ON public.ai_transparency_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
