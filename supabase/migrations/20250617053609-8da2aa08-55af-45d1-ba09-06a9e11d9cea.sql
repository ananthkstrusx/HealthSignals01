
-- Create table for storing facial emotion analyses from video clips
CREATE TABLE public.facial_emotion_analyses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  video_url TEXT NOT NULL,
  video_duration NUMERIC,
  emotions_detected JSONB NOT NULL DEFAULT '[]'::jsonb,
  depression_indicators JSONB NOT NULL DEFAULT '[]'::jsonb,
  anxiety_indicators JSONB NOT NULL DEFAULT '[]'::jsonb,
  agitation_indicators JSONB NOT NULL DEFAULT '[]'::jsonb,
  overall_mood_score NUMERIC,
  confidence_score NUMERIC NOT NULL,
  analysis_timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  processing_metadata JSONB DEFAULT '{}' ::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add Row Level Security (RLS)
ALTER TABLE public.facial_emotion_analyses ENABLE ROW LEVEL SECURITY;

-- Create policies for facial_emotion_analyses
CREATE POLICY "Users can view their own facial analyses" 
  ON public.facial_emotion_analyses 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own facial analyses" 
  ON public.facial_emotion_analyses 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own facial analyses" 
  ON public.facial_emotion_analyses 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own facial analyses" 
  ON public.facial_emotion_analyses 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Add indexes for better performance
CREATE INDEX idx_facial_emotion_analyses_user_id ON public.facial_emotion_analyses(user_id);
CREATE INDEX idx_facial_emotion_analyses_timestamp ON public.facial_emotion_analyses(analysis_timestamp DESC);
CREATE INDEX idx_facial_emotion_analyses_mood_score ON public.facial_emotion_analyses(overall_mood_score);

-- Add trigger for updated_at timestamp
CREATE TRIGGER update_facial_emotion_analyses_updated_at
  BEFORE UPDATE ON public.facial_emotion_analyses
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
