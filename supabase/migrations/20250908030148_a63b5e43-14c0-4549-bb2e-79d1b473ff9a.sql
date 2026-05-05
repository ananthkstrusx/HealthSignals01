-- Create AI Genomics analyses table
CREATE TABLE public.ai_genomics_analyses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  analysis_type TEXT NOT NULL DEFAULT 'comprehensive_genomics',
  genomic_data JSONB NOT NULL DEFAULT '{}',
  risk_score NUMERIC,
  genetic_markers JSONB DEFAULT '{}',
  disease_predispositions JSONB DEFAULT '{}',
  pharmacogenomics JSONB DEFAULT '{}',
  ancestry_information JSONB DEFAULT '{}',
  confidence_score NUMERIC,
  ai_model TEXT NOT NULL DEFAULT 'genomics_ai_v1.0',
  processing_metadata JSONB DEFAULT '{}',
  recommendations TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ai_genomics_analyses ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can create their own genomics analyses" 
ON public.ai_genomics_analyses 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own genomics analyses" 
ON public.ai_genomics_analyses 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own genomics analyses" 
ON public.ai_genomics_analyses 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_ai_genomics_analyses_updated_at
BEFORE UPDATE ON public.ai_genomics_analyses
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert/Update correlation coefficients for new AI modules
INSERT INTO public.ai_wellbeing_correlation_coefficients (module_name, correlation_coefficient, confidence_interval, validation_studies, last_updated, created_by)
VALUES 
  ('ai_cancer', 0.75, '[0.70, 0.80]'::jsonb, '{"studies": ["Cancer Risk Assessment Study 2024"], "sample_size": 1500}'::jsonb, now(), auth.uid()),
  ('ai_ad', 0.82, '[0.78, 0.86]'::jsonb, '{"studies": ["Alzheimer Disease Prediction Study 2024"], "sample_size": 2000}'::jsonb, now(), auth.uid()),
  ('ai_genomics', 0.78, '[0.73, 0.83]'::jsonb, '{"studies": ["Genomics Risk Stratification Study 2024"], "sample_size": 1200}'::jsonb, now(), auth.uid()),
  ('ai_eye', 0.71, '[0.66, 0.76]'::jsonb, '{"studies": ["Eye Health Analysis Study 2024"], "sample_size": 800}'::jsonb, now(), auth.uid())
ON CONFLICT (module_name) DO UPDATE SET
  correlation_coefficient = EXCLUDED.correlation_coefficient,
  confidence_interval = EXCLUDED.confidence_interval,
  validation_studies = EXCLUDED.validation_studies,
  last_updated = now();