
-- Add enhanced speech analysis columns to neuropsychiatric_assessments table
ALTER TABLE public.neuropsychiatric_assessments 
ADD COLUMN IF NOT EXISTS speech_prosodic_features JSONB,
ADD COLUMN IF NOT EXISTS speech_emotional_tone JSONB,
ADD COLUMN IF NOT EXISTS speech_dialect_analysis JSONB,
ADD COLUMN IF NOT EXISTS speech_temporal_progression JSONB,
ADD COLUMN IF NOT EXISTS speech_multimodal_fusion JSONB,
ADD COLUMN IF NOT EXISTS speech_clinical_interpretation TEXT,
ADD COLUMN IF NOT EXISTS speech_model_versions JSONB;

-- Create table for synthetic speech training data
CREATE TABLE IF NOT EXISTS public.synthetic_speech_training_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users NOT NULL,
  ethnicity TEXT NOT NULL,
  condition TEXT NOT NULL,
  sample_count INTEGER NOT NULL,
  dataset JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS for synthetic speech training data
ALTER TABLE public.synthetic_speech_training_data ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for synthetic speech training data
CREATE POLICY "Users can view their own synthetic speech data" 
  ON public.synthetic_speech_training_data 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own synthetic speech data" 
  ON public.synthetic_speech_training_data 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Create table for speech analysis sessions
CREATE TABLE IF NOT EXISTS public.speech_analysis_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users NOT NULL,
  assessment_id UUID REFERENCES public.neuropsychiatric_assessments,
  session_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  prosodic_features JSONB,
  emotional_markers JSONB,
  dialect_robustness JSONB,
  temporal_changes JSONB,
  multimodal_weights JSONB,
  clinical_summary TEXT,
  model_versions JSONB,
  confidence_score NUMERIC(5,2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS for speech analysis sessions
ALTER TABLE public.speech_analysis_sessions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for speech analysis sessions
CREATE POLICY "Users can view their own speech analysis sessions" 
  ON public.speech_analysis_sessions 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own speech analysis sessions" 
  ON public.speech_analysis_sessions 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own speech analysis sessions" 
  ON public.speech_analysis_sessions 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Add updated_at trigger for synthetic_speech_training_data
CREATE OR REPLACE FUNCTION update_synthetic_speech_training_data_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_synthetic_speech_training_data_updated_at
  BEFORE UPDATE ON public.synthetic_speech_training_data
  FOR EACH ROW EXECUTE FUNCTION update_synthetic_speech_training_data_updated_at();

-- Add updated_at trigger for speech_analysis_sessions
CREATE OR REPLACE FUNCTION update_speech_analysis_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_speech_analysis_sessions_updated_at
  BEFORE UPDATE ON public.speech_analysis_sessions
  FOR EACH ROW EXECUTE FUNCTION update_speech_analysis_sessions_updated_at();
