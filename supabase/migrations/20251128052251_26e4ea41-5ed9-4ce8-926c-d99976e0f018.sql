-- AI Wound Management System Database Schema

-- Patients table (for wound care)
CREATE TABLE IF NOT EXISTS public.wound_patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  age INTEGER,
  sex TEXT,
  mrn TEXT UNIQUE,
  comorbidities JSONB DEFAULT '{}',
  risk_scores JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Wound sessions
CREATE TABLE IF NOT EXISTS public.wound_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES public.wound_patients(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id),
  session_timestamp TIMESTAMPTZ DEFAULT now(),
  location_on_body TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Wound images
CREATE TABLE IF NOT EXISTS public.wound_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.wound_sessions(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  metadata_json JSONB DEFAULT '{}',
  qc_status TEXT DEFAULT 'pending',
  qc_issues JSONB DEFAULT '[]',
  device_type TEXT,
  focal_length NUMERIC,
  exposure_time NUMERIC,
  distance_cm NUMERIC,
  has_scale_marker BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- AI inference results
CREATE TABLE IF NOT EXISTS public.wound_ai_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.wound_sessions(id) ON DELETE CASCADE,
  image_id UUID REFERENCES public.wound_images(id) ON DELETE CASCADE,
  
  -- Segmentation data
  mask_rle TEXT,
  mask_url TEXT,
  
  -- Measurements
  area_cm2 NUMERIC,
  perimeter_cm NUMERIC,
  long_axis_cm NUMERIC,
  short_axis_cm NUMERIC,
  volume_cm3 NUMERIC,
  
  -- Tissue classification
  tissue_breakdown JSONB DEFAULT '{}',
  epithelial_percent NUMERIC,
  granulation_percent NUMERIC,
  slough_percent NUMERIC,
  necrotic_percent NUMERIC,
  
  -- Peri-wound analysis
  erythema_detected BOOLEAN DEFAULT false,
  maceration_detected BOOLEAN DEFAULT false,
  edema_detected BOOLEAN DEFAULT false,
  peri_wound_score NUMERIC,
  
  -- Clinical scores
  push_score NUMERIC,
  time_score JSONB DEFAULT '{}',
  healing_velocity NUMERIC,
  
  -- Infection risk
  infection_risk_score NUMERIC,
  infection_indicators JSONB DEFAULT '[]',
  
  -- Healing prediction
  healing_prediction JSONB DEFAULT '{}',
  predicted_healing_days INTEGER,
  healing_trajectory TEXT,
  
  -- Model metadata
  model_version TEXT,
  confidence_score NUMERIC,
  processing_time_ms INTEGER,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Clinician corrections
CREATE TABLE IF NOT EXISTS public.wound_corrections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  result_id UUID REFERENCES public.wound_ai_results(id) ON DELETE CASCADE,
  corrected_by UUID REFERENCES auth.users(id),
  correction_type TEXT,
  original_mask TEXT,
  corrected_mask TEXT,
  original_measurements JSONB,
  corrected_measurements JSONB,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.wound_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wound_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wound_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wound_ai_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wound_corrections ENABLE ROW LEVEL SECURITY;

-- RLS Policies for wound_patients
CREATE POLICY "Users can view their own wound patients"
  ON public.wound_patients FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create wound patients"
  ON public.wound_patients FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own wound patients"
  ON public.wound_patients FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own wound patients"
  ON public.wound_patients FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for wound_sessions
CREATE POLICY "Users can view wound sessions for their patients"
  ON public.wound_sessions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.wound_patients
      WHERE id = wound_sessions.patient_id
      AND user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create wound sessions"
  ON public.wound_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their wound sessions"
  ON public.wound_sessions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their wound sessions"
  ON public.wound_sessions FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for wound_images
CREATE POLICY "Users can view wound images from their sessions"
  ON public.wound_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.wound_sessions ws
      JOIN public.wound_patients wp ON ws.patient_id = wp.id
      WHERE ws.id = wound_images.session_id
      AND wp.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create wound images"
  ON public.wound_images FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.wound_sessions
      WHERE id = session_id
      AND user_id = auth.uid()
    )
  );

-- RLS Policies for wound_ai_results
CREATE POLICY "Users can view AI results for their sessions"
  ON public.wound_ai_results FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.wound_sessions ws
      JOIN public.wound_patients wp ON ws.patient_id = wp.id
      WHERE ws.id = wound_ai_results.session_id
      AND wp.user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert AI results"
  ON public.wound_ai_results FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update AI results for their sessions"
  ON public.wound_ai_results FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.wound_sessions ws
      JOIN public.wound_patients wp ON ws.patient_id = wp.id
      WHERE ws.id = wound_ai_results.session_id
      AND wp.user_id = auth.uid()
    )
  );

-- RLS Policies for wound_corrections
CREATE POLICY "Users can view their corrections"
  ON public.wound_corrections FOR SELECT
  USING (auth.uid() = corrected_by);

CREATE POLICY "Users can create corrections"
  ON public.wound_corrections FOR INSERT
  WITH CHECK (auth.uid() = corrected_by);

-- Create updated_at trigger function if not exists
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add updated_at triggers
CREATE TRIGGER wound_patients_updated_at
  BEFORE UPDATE ON public.wound_patients
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER wound_sessions_updated_at
  BEFORE UPDATE ON public.wound_sessions
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER wound_ai_results_updated_at
  BEFORE UPDATE ON public.wound_ai_results
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Create indexes for performance
CREATE INDEX idx_wound_patients_user_id ON public.wound_patients(user_id);
CREATE INDEX idx_wound_sessions_patient_id ON public.wound_sessions(patient_id);
CREATE INDEX idx_wound_sessions_user_id ON public.wound_sessions(user_id);
CREATE INDEX idx_wound_images_session_id ON public.wound_images(session_id);
CREATE INDEX idx_wound_ai_results_session_id ON public.wound_ai_results(session_id);
CREATE INDEX idx_wound_corrections_result_id ON public.wound_corrections(result_id);

-- Storage bucket for wound images
INSERT INTO storage.buckets (id, name, public) 
VALUES ('wound-images', 'wound-images', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for wound images
CREATE POLICY "Users can upload wound images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'wound-images' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can view their wound images"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'wound-images'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can update their wound images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'wound-images'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their wound images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'wound-images'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );