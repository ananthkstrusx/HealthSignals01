
-- Create a table for storing biomarker risk assessments
CREATE TABLE public.biomarker_risk_assessments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  biomarker_reading_id UUID REFERENCES public.ai_biomarker_readings(id),
  cardiac_risk_score NUMERIC,
  cardiac_risk_level TEXT,
  diabetes_risk_score NUMERIC,
  diabetes_risk_level TEXT,
  cardiovascular_risk_score NUMERIC,
  cardiovascular_risk_level TEXT,
  metabolic_risk_score NUMERIC,
  metabolic_risk_level TEXT,
  overall_health_risk_score NUMERIC,
  overall_health_risk_level TEXT,
  risk_factors JSONB DEFAULT '{}',
  recommendations JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add Row Level Security
ALTER TABLE public.biomarker_risk_assessments ENABLE ROW LEVEL SECURITY;

-- Create policies for RLS
CREATE POLICY "Users can view their own risk assessments" 
  ON public.biomarker_risk_assessments 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own risk assessments" 
  ON public.biomarker_risk_assessments 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own risk assessments" 
  ON public.biomarker_risk_assessments 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_biomarker_risk_assessments_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_biomarker_risk_assessments_updated_at
  BEFORE UPDATE ON public.biomarker_risk_assessments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_biomarker_risk_assessments_updated_at();
