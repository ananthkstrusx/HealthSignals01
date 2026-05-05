
-- NeuroDataSessions: Each entry is a user's multimodal scan session (EEG, ECG, Speech, Video, Biomarkers)
CREATE TABLE public.neuro_data_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  session_datetime TIMESTAMP WITH TIME ZONE DEFAULT now(),
  session_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- EEG Data per session
CREATE TABLE public.eeg_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.neuro_data_sessions(id) ON DELETE CASCADE,
  raw_eeg JSONB,  -- raw time series data or file references
  spectral_features JSONB, -- PyEEG features etc.
  channels INTEGER,
  sampling_rate INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ECG Data per session
CREATE TABLE public.ecg_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.neuro_data_sessions(id) ON DELETE CASCADE,
  raw_ecg JSONB,
  hrv_features JSONB, -- NeuroKit2 outputs etc.
  heart_rate INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Speech Data per session
CREATE TABLE public.speech_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.neuro_data_sessions(id) ON DELETE CASCADE,
  raw_audio JSONB, -- file/metainfo
  sentiment_scores JSONB, -- speechbrain/AI metrics
  transcription TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Facial Video per session
CREATE TABLE public.facial_video_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.neuro_data_sessions(id) ON DELETE CASCADE,
  raw_video JSONB,
  micro_expression_scores JSONB, -- DeepLabCut/AI outputs
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Biomarker Data per session (links to ai_biomarker_readings if needed)
CREATE TABLE public.neuro_biomarker_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.neuro_data_sessions(id) ON DELETE CASCADE,
  biomarker_json JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Fused Feature Set (session-level fusion across above)
CREATE TABLE public.neuro_fused_features (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.neuro_data_sessions(id) ON DELETE CASCADE,
  features_json JSONB, -- Final fusion vector for AI modeling
  fusion_method TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Diagnosis Outputs per session (with explainability and provenance)
CREATE TABLE public.neuro_ai_diagnosis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.neuro_data_sessions(id) ON DELETE CASCADE,
  diagnosis_labels JSONB,        -- e.g., {depression: score, anxiety: score}
  confidence_scores JSONB,
  explainable_ai_report JSONB,   -- XAI Toolkit output, etc.
  ai_engine_version TEXT,
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Therapy Recommendation History (tracks all adjustments, personalized vectors, audit log)
CREATE TABLE public.neuro_therapy_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  session_id UUID REFERENCES public.neuro_data_sessions(id),
  recommendation_json JSONB,     -- CBT, medication, stabilization, etc.
  personalization_json JSONB,    -- Patient calibration vector, adaptation details
  compliance_checked BOOLEAN DEFAULT FALSE,
  logged_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Bias Mitigation/Audit Log
CREATE TABLE public.neuro_bias_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.neuro_data_sessions(id),
  demographic_features JSONB, -- age, sex, ethnicity, etc
  bias_checks JSONB,          -- fairness assessment results
  mitigation_steps JSONB,     -- what was done, if anything
  audited_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Minimal RLS to allow only the user (and optionally medical team) to access their data
ALTER TABLE public.neuro_data_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own sessions" ON public.neuro_data_sessions
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

ALTER TABLE public.eeg_data ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own EEG data" ON public.eeg_data
  USING (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()))
  WITH CHECK (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()));

ALTER TABLE public.ecg_data ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own ECG data" ON public.ecg_data
  USING (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()))
  WITH CHECK (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()));

ALTER TABLE public.speech_data ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own Speech data" ON public.speech_data
  USING (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()))
  WITH CHECK (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()));

ALTER TABLE public.facial_video_data ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own Facial Video data" ON public.facial_video_data
  USING (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()))
  WITH CHECK (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()));

ALTER TABLE public.neuro_biomarker_data ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own Biomarker data" ON public.neuro_biomarker_data
  USING (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()))
  WITH CHECK (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()));

ALTER TABLE public.neuro_fused_features ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own fused features" ON public.neuro_fused_features
  USING (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()))
  WITH CHECK (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()));

ALTER TABLE public.neuro_ai_diagnosis ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own diagnosis" ON public.neuro_ai_diagnosis
  USING (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()))
  WITH CHECK (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()));

ALTER TABLE public.neuro_therapy_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own therapy history" ON public.neuro_therapy_history
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

ALTER TABLE public.neuro_bias_audit ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own bias audits" ON public.neuro_bias_audit
  USING (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()))
  WITH CHECK (session_id IN (SELECT id FROM public.neuro_data_sessions WHERE user_id = auth.uid()));

