-- Create respiratory_patients table for patient management
CREATE TABLE public.respiratory_patients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  patient_name TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  date_of_birth DATE,
  gender TEXT,
  medical_conditions JSONB DEFAULT '[]'::jsonb,
  smoking_history TEXT,
  respiratory_conditions JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create respiratory_sessions table for recording sessions
CREATE TABLE public.respiratory_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  patient_id UUID REFERENCES public.respiratory_patients(id) ON DELETE CASCADE,
  session_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  recording_duration_seconds INTEGER,
  audio_file_url TEXT,
  video_file_url TEXT,
  environment_data JSONB DEFAULT '{}'::jsonb,
  device_info JSONB DEFAULT '{}'::jsonb,
  quality_score NUMERIC(5,2),
  status TEXT DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create respiratory_ai_results table for AI analysis results
CREATE TABLE public.respiratory_ai_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES public.respiratory_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  
  -- FRDE Engine metrics
  respiratory_rate NUMERIC(5,2),
  respiratory_rate_variability NUMERIC(5,2),
  breath_depth_index NUMERIC(5,2),
  inhalation_exhalation_ratio NUMERIC(5,2),
  breath_cycle_regularity NUMERIC(5,2),
  
  -- Waveform analysis
  waveform_data JSONB DEFAULT '[]'::jsonb,
  spectral_analysis JSONB DEFAULT '{}'::jsonb,
  
  -- Sound analysis
  wheeze_detected BOOLEAN DEFAULT false,
  crackle_detected BOOLEAN DEFAULT false,
  stridor_detected BOOLEAN DEFAULT false,
  sound_classifications JSONB DEFAULT '[]'::jsonb,
  
  -- Quality metrics
  signal_quality_score NUMERIC(5,2),
  motion_artifact_score NUMERIC(5,2),
  noise_level_db NUMERIC(5,2),
  
  -- Risk assessment
  risk_level TEXT,
  risk_factors JSONB DEFAULT '[]'::jsonb,
  recommendations JSONB DEFAULT '[]'::jsonb,
  
  -- Model metadata
  model_version TEXT,
  confidence_score NUMERIC(5,2),
  processing_metadata JSONB DEFAULT '{}'::jsonb,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.respiratory_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.respiratory_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.respiratory_ai_results ENABLE ROW LEVEL SECURITY;

-- RLS policies for respiratory_patients
CREATE POLICY "Users can view their own respiratory patients"
  ON public.respiratory_patients FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own respiratory patients"
  ON public.respiratory_patients FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own respiratory patients"
  ON public.respiratory_patients FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own respiratory patients"
  ON public.respiratory_patients FOR DELETE
  USING (auth.uid() = user_id);

-- RLS policies for respiratory_sessions
CREATE POLICY "Users can view their own respiratory sessions"
  ON public.respiratory_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own respiratory sessions"
  ON public.respiratory_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own respiratory sessions"
  ON public.respiratory_sessions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own respiratory sessions"
  ON public.respiratory_sessions FOR DELETE
  USING (auth.uid() = user_id);

-- RLS policies for respiratory_ai_results
CREATE POLICY "Users can view their own respiratory results"
  ON public.respiratory_ai_results FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own respiratory results"
  ON public.respiratory_ai_results FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own respiratory results"
  ON public.respiratory_ai_results FOR UPDATE
  USING (auth.uid() = user_id);

-- Create storage bucket for respiratory recordings
INSERT INTO storage.buckets (id, name, public) 
VALUES ('respiratory-recordings', 'respiratory-recordings', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Users can upload their own respiratory recordings"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'respiratory-recordings' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own respiratory recordings"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'respiratory-recordings' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own respiratory recordings"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'respiratory-recordings' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create indexes for performance
CREATE INDEX idx_respiratory_patients_user_id ON public.respiratory_patients(user_id);
CREATE INDEX idx_respiratory_sessions_user_id ON public.respiratory_sessions(user_id);
CREATE INDEX idx_respiratory_sessions_patient_id ON public.respiratory_sessions(patient_id);
CREATE INDEX idx_respiratory_ai_results_session_id ON public.respiratory_ai_results(session_id);
CREATE INDEX idx_respiratory_ai_results_user_id ON public.respiratory_ai_results(user_id);