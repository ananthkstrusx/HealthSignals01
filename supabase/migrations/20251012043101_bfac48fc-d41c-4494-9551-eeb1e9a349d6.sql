-- ============================================
-- FORECURA AVATAR EXPERIENCE LAYER DATABASE
-- Version 1.0 - Avatar Vault & Enrollment System
-- ============================================

-- Avatar Vault: Secure storage for avatar profiles
CREATE TABLE IF NOT EXISTS public.avatar_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  avatar_id TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_type TEXT NOT NULL CHECK (user_type IN ('physician', 'patient')),
  display_name TEXT NOT NULL,
  
  -- Face embeddings & profile
  face_profile_id TEXT NOT NULL,
  face_embedding JSONB NOT NULL,
  canonical_portrait_url TEXT NOT NULL,
  face_landmarks JSONB,
  
  -- Voice embeddings & profile
  voice_profile_id TEXT NOT NULL,
  voice_embedding JSONB NOT NULL,
  voice_characteristics JSONB,
  
  -- Original video metadata
  original_video_url TEXT,
  video_duration_seconds INTEGER,
  video_quality_score NUMERIC(3,2),
  
  -- Consent & compliance
  consent_signed BOOLEAN NOT NULL DEFAULT false,
  consent_timestamp TIMESTAMP WITH TIME ZONE,
  consent_ip_address INET,
  
  -- Status tracking
  status TEXT NOT NULL DEFAULT 'enrolled' CHECK (status IN ('enrolled', 'active', 'suspended', 'revoked')),
  enrollment_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_used_at TIMESTAMP WITH TIME ZONE,
  usage_count INTEGER DEFAULT 0,
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Biomarker presentation sessions
CREATE TABLE IF NOT EXISTS public.avatar_biomarker_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT UNIQUE NOT NULL,
  avatar_id TEXT NOT NULL REFERENCES public.avatar_profiles(avatar_id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Biomarker data source
  biomarker_reading_id UUID REFERENCES public.ai_biomarker_readings(id),
  scan_timestamp TIMESTAMP WITH TIME ZONE,
  
  -- Generated content
  summary_text TEXT NOT NULL,
  display_text TEXT,
  action_items JSONB DEFAULT '[]'::jsonb,
  urgency_flag TEXT CHECK (urgency_flag IN ('low', 'medium', 'high', 'critical')),
  
  -- Avatar presentation settings
  language TEXT NOT NULL DEFAULT 'en-US',
  speech_style JSONB DEFAULT '{"tone":"reassuring","speed":"normal","pitch":"neutral"}'::jsonb,
  avatar_expression TEXT DEFAULT 'gentle_smile',
  
  -- Media outputs
  audio_url TEXT,
  video_url TEXT,
  transcript TEXT,
  
  -- Streaming info
  webrtc_session_id TEXT,
  streaming_started_at TIMESTAMP WITH TIME ZONE,
  streaming_ended_at TIMESTAMP WITH TIME ZONE,
  
  -- Interaction tracking
  patient_viewed BOOLEAN DEFAULT false,
  patient_viewed_at TIMESTAMP WITH TIME ZONE,
  follow_up_questions JSONB DEFAULT '[]'::jsonb,
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Avatar conversation interactions
CREATE TABLE IF NOT EXISTS public.avatar_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  avatar_id TEXT NOT NULL REFERENCES public.avatar_profiles(avatar_id),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Conversation turn
  turn_number INTEGER NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  
  -- Media
  audio_url TEXT,
  video_url TEXT,
  
  -- Context
  biomarker_context JSONB,
  conversation_context JSONB,
  
  -- Timestamp
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Avatar usage audit log
CREATE TABLE IF NOT EXISTS public.avatar_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  avatar_id TEXT NOT NULL REFERENCES public.avatar_profiles(avatar_id),
  session_id TEXT,
  user_id UUID REFERENCES auth.users(id),
  
  -- Action details
  action_type TEXT NOT NULL CHECK (action_type IN ('enrollment', 'biomarker_presentation', 'conversation', 'stream_start', 'stream_end', 'consent_revoked')),
  action_details JSONB DEFAULT '{}'::jsonb,
  
  -- Compliance tracking
  ip_address INET,
  user_agent TEXT,
  
  -- Timestamp
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_avatar_profiles_user_id ON public.avatar_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_avatar_profiles_avatar_id ON public.avatar_profiles(avatar_id);
CREATE INDEX IF NOT EXISTS idx_avatar_profiles_status ON public.avatar_profiles(status);

CREATE INDEX IF NOT EXISTS idx_avatar_biomarker_sessions_avatar_id ON public.avatar_biomarker_sessions(avatar_id);
CREATE INDEX IF NOT EXISTS idx_avatar_biomarker_sessions_patient_id ON public.avatar_biomarker_sessions(patient_id);
CREATE INDEX IF NOT EXISTS idx_avatar_biomarker_sessions_reading_id ON public.avatar_biomarker_sessions(biomarker_reading_id);
CREATE INDEX IF NOT EXISTS idx_avatar_biomarker_sessions_session_id ON public.avatar_biomarker_sessions(session_id);

CREATE INDEX IF NOT EXISTS idx_avatar_conversations_session_id ON public.avatar_conversations(session_id);
CREATE INDEX IF NOT EXISTS idx_avatar_conversations_avatar_id ON public.avatar_conversations(avatar_id);
CREATE INDEX IF NOT EXISTS idx_avatar_conversations_user_id ON public.avatar_conversations(user_id);

CREATE INDEX IF NOT EXISTS idx_avatar_usage_logs_avatar_id ON public.avatar_usage_logs(avatar_id);
CREATE INDEX IF NOT EXISTS idx_avatar_usage_logs_session_id ON public.avatar_usage_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_avatar_usage_logs_action_type ON public.avatar_usage_logs(action_type);

-- RLS Policies
ALTER TABLE public.avatar_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.avatar_biomarker_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.avatar_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.avatar_usage_logs ENABLE ROW LEVEL SECURITY;

-- Avatar profiles: users can manage their own avatars
CREATE POLICY "Users can view their own avatar profiles"
  ON public.avatar_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own avatar profiles"
  ON public.avatar_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own avatar profiles"
  ON public.avatar_profiles FOR UPDATE
  USING (auth.uid() = user_id);

-- Biomarker sessions: patients can view their own sessions
CREATE POLICY "Patients can view their own biomarker sessions"
  ON public.avatar_biomarker_sessions FOR SELECT
  USING (auth.uid() = patient_id);

CREATE POLICY "System can create biomarker sessions"
  ON public.avatar_biomarker_sessions FOR INSERT
  WITH CHECK (true);

-- Conversations: users can view their own conversations
CREATE POLICY "Users can view their own conversations"
  ON public.avatar_conversations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own conversations"
  ON public.avatar_conversations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Usage logs: users can view their own usage
CREATE POLICY "Users can view their own usage logs"
  ON public.avatar_usage_logs FOR SELECT
  USING (auth.uid() = user_id);

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_avatar_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER update_avatar_profiles_updated_at
  BEFORE UPDATE ON public.avatar_profiles
  FOR EACH ROW EXECUTE FUNCTION update_avatar_updated_at();

CREATE TRIGGER update_avatar_biomarker_sessions_updated_at
  BEFORE UPDATE ON public.avatar_biomarker_sessions
  FOR EACH ROW EXECUTE FUNCTION update_avatar_updated_at();