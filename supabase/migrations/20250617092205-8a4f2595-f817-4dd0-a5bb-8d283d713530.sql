
-- Create table for AI health scoring results
CREATE TABLE public.ai_health_scores (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  scan_id UUID REFERENCES public.ai_biomarker_readings(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  -- Stress Level Estimation
  stress_level NUMERIC,
  stress_confidence_score NUMERIC,
  hrv_patterns JSONB DEFAULT '{}',
  sns_pns_balance JSONB DEFAULT '{}',
  lstm_cnn_model_output JSONB DEFAULT '{}',
  
  -- Heart Disease Risk Assessment
  heart_disease_risk_score NUMERIC,
  heart_disease_confidence NUMERIC,
  hrv_metrics JSONB DEFAULT '{}', -- LF/HF ratio, SDNN, RMSSD
  arrhythmia_detection JSONB DEFAULT '{}',
  transformer_model_output JSONB DEFAULT '{}',
  ecg_calibration_data JSONB DEFAULT '{}',
  
  -- Diabetes Risk Prediction
  diabetes_risk_score NUMERIC,
  diabetes_confidence NUMERIC,
  pulse_wave_variability JSONB DEFAULT '{}',
  microvascular_patterns JSONB DEFAULT '{}',
  gan_discriminator_output JSONB DEFAULT '{}',
  adaptive_risk_factors JSONB DEFAULT '{}',
  
  -- Explainability and transparency
  model_explainability JSONB DEFAULT '{}',
  risk_assessment_reasoning JSONB DEFAULT '{}',
  federated_learning_metadata JSONB DEFAULT '{}',
  
  -- Overall metrics
  overall_health_score NUMERIC,
  raw_rppg_data JSONB DEFAULT '{}',
  processing_metadata JSONB DEFAULT '{}'
);

-- Add RLS policies
ALTER TABLE public.ai_health_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own health scores" 
  ON public.ai_health_scores 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own health scores" 
  ON public.ai_health_scores 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own health scores" 
  ON public.ai_health_scores 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Add trigger for updated_at
CREATE TRIGGER update_ai_health_scores_updated_at
  BEFORE UPDATE ON public.ai_health_scores
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for performance
CREATE INDEX idx_ai_health_scores_user_id ON public.ai_health_scores(user_id);
CREATE INDEX idx_ai_health_scores_scan_id ON public.ai_health_scores(scan_id);
CREATE INDEX idx_ai_health_scores_created_at ON public.ai_health_scores(created_at);
