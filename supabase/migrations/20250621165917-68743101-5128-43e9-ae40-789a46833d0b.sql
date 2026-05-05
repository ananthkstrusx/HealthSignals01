
-- Split the large migration into focused parts
-- Part 1: ECG Storage bucket for images
INSERT INTO storage.buckets (id, name, public) 
VALUES ('ecg-uploads', 'ecg-uploads', true)
ON CONFLICT (id) DO NOTHING;

-- Part 2: ECG Image Analysis table
CREATE TABLE IF NOT EXISTS public.ecg_image_analyses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  image_url TEXT NOT NULL,
  image_type TEXT NOT NULL CHECK (image_type IN ('1-lead', '12-lead')),
  source_type TEXT NOT NULL DEFAULT 'upload' CHECK (source_type IN ('upload', 'live_feed', 'camera')),
  original_filename TEXT,
  file_size BIGINT,
  analysis_status TEXT NOT NULL DEFAULT 'pending' CHECK (analysis_status IN ('pending', 'processing', 'completed', 'failed')),
  ai_results JSONB DEFAULT '{}'::jsonb,
  confidence_score NUMERIC,
  detected_rhythms JSONB DEFAULT '[]'::jsonb,
  abnormalities JSONB DEFAULT '[]'::jsonb,
  measurements JSONB DEFAULT '{}'::jsonb,
  recommendations TEXT[],
  processing_time_ms INTEGER,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Part 3: ECG Live Feed Sessions table
CREATE TABLE IF NOT EXISTS public.ecg_live_feed_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  session_name TEXT NOT NULL,
  feed_type TEXT NOT NULL DEFAULT 'camera' CHECK (feed_type IN ('camera', 'device', 'simulator')),
  lead_configuration TEXT NOT NULL CHECK (lead_configuration IN ('1-lead', '12-lead')),
  session_status TEXT NOT NULL DEFAULT 'active' CHECK (session_status IN ('active', 'paused', 'stopped', 'completed')),
  duration_seconds INTEGER DEFAULT 0,
  sample_rate INTEGER DEFAULT 250,
  data_quality_score NUMERIC,
  real_time_analysis JSONB DEFAULT '{}'::jsonb,
  captured_frames INTEGER DEFAULT 0,
  session_metadata JSONB DEFAULT '{}'::jsonb,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  ended_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_ecg_image_analyses_user_id ON public.ecg_image_analyses(user_id);
CREATE INDEX IF NOT EXISTS idx_ecg_image_analyses_status ON public.ecg_image_analyses(analysis_status);
CREATE INDEX IF NOT EXISTS idx_ecg_live_feed_sessions_user_id ON public.ecg_live_feed_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_ecg_live_feed_sessions_status ON public.ecg_live_feed_sessions(session_status);

-- Enable RLS
ALTER TABLE public.ecg_image_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_live_feed_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own ECG image analyses" 
  ON public.ecg_image_analyses 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own ECG image analyses" 
  ON public.ecg_image_analyses 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ECG image analyses" 
  ON public.ecg_image_analyses 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own ECG live feed sessions" 
  ON public.ecg_live_feed_sessions 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own ECG live feed sessions" 
  ON public.ecg_live_feed_sessions 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ECG live feed sessions" 
  ON public.ecg_live_feed_sessions 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Storage policies for ECG uploads
CREATE POLICY "Users can upload ECG images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'ecg-uploads' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can view their ECG images" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'ecg-uploads' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Update triggers
CREATE OR REPLACE FUNCTION public.update_ecg_image_analyses_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_ecg_live_feed_sessions_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_ecg_image_analyses_updated_at
  BEFORE UPDATE ON public.ecg_image_analyses
  FOR EACH ROW
  EXECUTE FUNCTION public.update_ecg_image_analyses_updated_at();

CREATE TRIGGER update_ecg_live_feed_sessions_updated_at
  BEFORE UPDATE ON public.ecg_live_feed_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_ecg_live_feed_sessions_updated_at();
