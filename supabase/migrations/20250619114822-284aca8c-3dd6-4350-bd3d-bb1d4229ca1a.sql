
-- Create table for AI neuropsychiatric behavioral analysis
CREATE TABLE IF NOT EXISTS public.ai_neuropsych_behavioral_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users NOT NULL,
  session_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  eye_movement_patterns JSONB DEFAULT '{}',
  attention_focus_score NUMERIC(5,2),
  distraction_events JSONB DEFAULT '[]',
  suspicious_behavior_indicators JSONB DEFAULT '{}',
  estimated_body_temperature NUMERIC(4,1),
  skin_temperature_analysis JSONB DEFAULT '{}',
  behavioral_anomalies JSONB DEFAULT '{}',
  confidence_scores JSONB DEFAULT '{}',
  analysis_duration_seconds INTEGER,
  camera_quality_score NUMERIC(3,1),
  environmental_factors JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS for the behavioral analysis table
ALTER TABLE public.ai_neuropsych_behavioral_analysis ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for behavioral analysis
CREATE POLICY "Users can view their own behavioral analysis" 
  ON public.ai_neuropsych_behavioral_analysis 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own behavioral analysis" 
  ON public.ai_neuropsych_behavioral_analysis 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own behavioral analysis" 
  ON public.ai_neuropsych_behavioral_analysis 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_ai_neuropsych_behavioral_analysis_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ai_neuropsych_behavioral_analysis_updated_at
  BEFORE UPDATE ON public.ai_neuropsych_behavioral_analysis
  FOR EACH ROW EXECUTE FUNCTION update_ai_neuropsych_behavioral_analysis_updated_at();
