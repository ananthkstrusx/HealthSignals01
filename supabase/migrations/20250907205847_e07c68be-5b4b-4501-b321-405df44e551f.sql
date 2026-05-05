-- Create enhanced AI Wellbeing Score tables with correlation-weighted ensemble model

-- Create correlation coefficients table for dynamic weighting
CREATE TABLE IF NOT EXISTS public.ai_wellbeing_correlation_coefficients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  module_name TEXT NOT NULL UNIQUE,
  base_weight NUMERIC NOT NULL DEFAULT 0,
  correlation_coefficient NUMERIC NOT NULL DEFAULT 0.5,
  last_updated TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  validation_studies JSONB DEFAULT '{}',
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ai_wellbeing_correlation_coefficients ENABLE ROW LEVEL SECURITY;

-- Create policies for correlation coefficients (restricted access)
CREATE POLICY "Only authorized users can view correlation coefficients"
ON public.ai_wellbeing_correlation_coefficients
FOR SELECT
USING (
  (auth.jwt() ->> 'email') IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai')
  OR EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'super_user'
  )
);

CREATE POLICY "Only authorized users can modify correlation coefficients"
ON public.ai_wellbeing_correlation_coefficients
FOR ALL
USING (
  (auth.jwt() ->> 'email') IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai')
  OR EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'super_user'
  )
)
WITH CHECK (
  (auth.jwt() ->> 'email') IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai')
  OR EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'super_user'
  )
);

-- Insert initial base weights for all modules
INSERT INTO public.ai_wellbeing_correlation_coefficients (module_name, base_weight, correlation_coefficient) VALUES
-- Disease & Risk AI
('ai_disease_progression', 12, 0.85),
('ai_cancer_intelligence', 8, 0.78),
('ai_asd_360', 4, 0.65),
('ai_genomics', 10, 0.82),
-- Diagnostics AI
('ai_imaging', 8, 0.89),
('ai_ecg', 6, 0.85),
('ai_eye_analysis', 5, 0.79),
('ai_dermatology', 5, 0.72),
-- Cognition & Psychiatry
('ai_cognitive_assessment', 6, 0.81),
('ai_neuro_psychiatry', 6, 0.74),
-- Lifestyle & Engagement
('ai_lifestyle', 6, 0.60),
('ai_nudging_rewards', 6, 0.58),
-- System Inputs
('ai_symptoms', 5, 0.67),
('ai_document_intelligence', 4, 0.88),
-- Health Dashboards
('diagnostic_data', 5, 0.92),
('clinical_data', 8, 0.90),
-- Biomarkers
('ai_biomarkers', 2, 0.87)
ON CONFLICT (module_name) DO UPDATE SET
  base_weight = EXCLUDED.base_weight,
  correlation_coefficient = EXCLUDED.correlation_coefficient,
  last_updated = now();

-- Create enhanced AI wellbeing scores table
DROP TABLE IF EXISTS public.ai_wellbeing_scores CASCADE;
CREATE TABLE public.ai_wellbeing_scores (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  overall_score NUMERIC NOT NULL,
  risk_level TEXT NOT NULL CHECK (risk_level IN ('Low', 'Medium', 'High', 'Critical')),
  score_category TEXT NOT NULL,
  
  -- Core calculation data
  ai_module_scores JSONB NOT NULL DEFAULT '{}',
  clinical_module_scores JSONB NOT NULL DEFAULT '{}',
  weighted_contributions JSONB NOT NULL DEFAULT '{}',
  
  -- Correlation-weighted ensemble metadata
  calculation_metadata JSONB NOT NULL DEFAULT '{}',
  correlation_adjustments JSONB NOT NULL DEFAULT '{}',
  proprietary_insights JSONB DEFAULT '{}',
  
  -- Patient-facing insights
  personalized_insights TEXT[] DEFAULT '{}',
  improvement_recommendations TEXT[] DEFAULT '{}',
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ai_wellbeing_scores ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own wellbeing scores"
ON public.ai_wellbeing_scores
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own wellbeing scores"
ON public.ai_wellbeing_scores
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own wellbeing scores"
ON public.ai_wellbeing_scores
FOR UPDATE
USING (auth.uid() = user_id);

-- Create LangGraph workflow execution table
CREATE TABLE IF NOT EXISTS public.ai_wellbeing_langgraph_executions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  execution_status TEXT NOT NULL DEFAULT 'pending' CHECK (execution_status IN ('pending', 'processing', 'completed', 'failed')),
  input_data JSONB NOT NULL DEFAULT '{}',
  correlation_weights JSONB NOT NULL DEFAULT '{}',
  calculation_steps JSONB NOT NULL DEFAULT '{}',
  output_score NUMERIC,
  execution_time_ms INTEGER,
  error_details TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.ai_wellbeing_langgraph_executions ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own executions"
ON public.ai_wellbeing_langgraph_executions
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own executions"
ON public.ai_wellbeing_langgraph_executions
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can update executions"
ON public.ai_wellbeing_langgraph_executions
FOR UPDATE
USING (true);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_wellbeing_scores_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ai_wellbeing_scores_updated_at
  BEFORE UPDATE ON public.ai_wellbeing_scores
  FOR EACH ROW
  EXECUTE FUNCTION update_wellbeing_scores_updated_at();