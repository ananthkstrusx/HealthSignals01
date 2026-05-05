-- Create cancer imaging analyses table
CREATE TABLE public.ai_cancer_imaging_analyses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  image_url TEXT NOT NULL,
  image_type TEXT NOT NULL CHECK (image_type IN ('ct', 'mri', 'x-ray', 'ultrasound', 'pet-ct', 'other')),
  organ_system TEXT NOT NULL,
  cancer_types_detected JSONB DEFAULT '[]'::JSONB,
  risk_level TEXT CHECK (risk_level IN ('very-low', 'low', 'medium', 'high', 'critical')),
  confidence_score NUMERIC CHECK (confidence_score >= 0 AND confidence_score <= 100),
  ai_model TEXT NOT NULL DEFAULT 'DeepOncology-v4.2',
  findings TEXT,
  detected_conditions JSONB DEFAULT '[]'::JSONB,
  recommendations JSONB DEFAULT '[]'::JSONB,
  pytorch_enhanced BOOLEAN DEFAULT true,
  feature_importance JSONB DEFAULT '{}'::JSONB,
  attention_maps JSONB DEFAULT '{}'::JSONB,
  uncertainty_metrics JSONB DEFAULT '{}'::JSONB,
  tumor_markers JSONB DEFAULT '{}'::JSONB,
  staging_prediction JSONB DEFAULT '{}'::JSONB,
  metastasis_indicators JSONB DEFAULT '{}'::JSONB,
  cancer_intelligence_analysis_id UUID,
  processing_metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ai_cancer_imaging_analyses ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own cancer imaging analyses" 
ON public.ai_cancer_imaging_analyses 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own cancer imaging analyses" 
ON public.ai_cancer_imaging_analyses 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own cancer imaging analyses" 
ON public.ai_cancer_imaging_analyses 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_ai_cancer_imaging_analyses_updated_at
BEFORE UPDATE ON public.ai_cancer_imaging_analyses
FOR EACH ROW
EXECUTE FUNCTION public.update_modified_column();

-- Create indexes for better performance
CREATE INDEX idx_ai_cancer_imaging_analyses_user_id ON public.ai_cancer_imaging_analyses(user_id);
CREATE INDEX idx_ai_cancer_imaging_analyses_organ_system ON public.ai_cancer_imaging_analyses(organ_system);
CREATE INDEX idx_ai_cancer_imaging_analyses_risk_level ON public.ai_cancer_imaging_analyses(risk_level);
CREATE INDEX idx_ai_cancer_imaging_analyses_created_at ON public.ai_cancer_imaging_analyses(created_at);