
-- Create circadian_signature_vectors table
CREATE TABLE public.circadian_signature_vectors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  csv_vector JSONB NOT NULL DEFAULT '{}',
  assessment_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  hrv_phase_drift NUMERIC,
  pulse_amplitude_variability NUMERIC,
  rsa_patterns JSONB DEFAULT '{}',
  time_of_day_entropy NUMERIC,
  session_count INTEGER DEFAULT 1,
  timestamp_spread NUMERIC,
  face_tracking_confidence NUMERIC,
  motion_artifacts_score NUMERIC,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create rhythm_alignment_scores table
CREATE TABLE public.rhythm_alignment_scores (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  rai_score NUMERIC NOT NULL,
  rai_drift NUMERIC,
  chronotype_class TEXT CHECK (chronotype_class IN ('morning', 'intermediate', 'evening')),
  cosine_similarity NUMERIC,
  time_sparsity NUMERIC,
  behavioral_weighting NUMERIC,
  confidence_score NUMERIC,
  assessment_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user_chronotypes table
CREATE TABLE public.user_chronotypes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  chronotype_class TEXT CHECK (chronotype_class IN ('morning', 'intermediate', 'evening')),
  confidence_score NUMERIC,
  behavioral_patterns JSONB DEFAULT '{}',
  cultural_adjustments JSONB DEFAULT '{}',
  last_assessment_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create circadian_rhythm_sessions table
CREATE TABLE public.circadian_rhythm_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  session_type TEXT CHECK (session_type IN ('morning', 'evening', 'midday')),
  session_timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  rppg_data JSONB DEFAULT '{}',
  face_tracking_confidence NUMERIC,
  motion_artifacts_score NUMERIC,
  light_exposure_level NUMERIC,
  activity_level TEXT,
  mood_score NUMERIC,
  processing_status TEXT DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create circadian_nudging_recommendations table
CREATE TABLE public.circadian_nudging_recommendations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  recommendation_type TEXT CHECK (recommendation_type IN ('light_exposure', 'sleep_hygiene', 'activity_timing', 'mood_support')),
  recommendation_text TEXT NOT NULL,
  priority_level TEXT CHECK (priority_level IN ('low', 'medium', 'high')),
  trigger_conditions JSONB DEFAULT '{}',
  effectiveness_score NUMERIC,
  is_active BOOLEAN DEFAULT true,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies for circadian_signature_vectors
ALTER TABLE public.circadian_signature_vectors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own circadian signature vectors" ON public.circadian_signature_vectors FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own circadian signature vectors" ON public.circadian_signature_vectors FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own circadian signature vectors" ON public.circadian_signature_vectors FOR UPDATE USING (auth.uid() = user_id);

-- Add RLS policies for rhythm_alignment_scores
ALTER TABLE public.rhythm_alignment_scores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own rhythm alignment scores" ON public.rhythm_alignment_scores FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own rhythm alignment scores" ON public.rhythm_alignment_scores FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own rhythm alignment scores" ON public.rhythm_alignment_scores FOR UPDATE USING (auth.uid() = user_id);

-- Add RLS policies for user_chronotypes
ALTER TABLE public.user_chronotypes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own chronotypes" ON public.user_chronotypes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own chronotypes" ON public.user_chronotypes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own chronotypes" ON public.user_chronotypes FOR UPDATE USING (auth.uid() = user_id);

-- Add RLS policies for circadian_rhythm_sessions
ALTER TABLE public.circadian_rhythm_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own circadian sessions" ON public.circadian_rhythm_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own circadian sessions" ON public.circadian_rhythm_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own circadian sessions" ON public.circadian_rhythm_sessions FOR UPDATE USING (auth.uid() = user_id);

-- Add RLS policies for circadian_nudging_recommendations
ALTER TABLE public.circadian_nudging_recommendations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own nudging recommendations" ON public.circadian_nudging_recommendations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own nudging recommendations" ON public.circadian_nudging_recommendations FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own nudging recommendations" ON public.circadian_nudging_recommendations FOR UPDATE USING (auth.uid() = user_id);

-- Add update triggers for updated_at columns
CREATE OR REPLACE FUNCTION update_circadian_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_circadian_signature_vectors_updated_at
  BEFORE UPDATE ON public.circadian_signature_vectors
  FOR EACH ROW EXECUTE FUNCTION update_circadian_updated_at();

CREATE TRIGGER update_rhythm_alignment_scores_updated_at
  BEFORE UPDATE ON public.rhythm_alignment_scores
  FOR EACH ROW EXECUTE FUNCTION update_circadian_updated_at();

CREATE TRIGGER update_user_chronotypes_updated_at
  BEFORE UPDATE ON public.user_chronotypes
  FOR EACH ROW EXECUTE FUNCTION update_circadian_updated_at();

CREATE TRIGGER update_circadian_rhythm_sessions_updated_at
  BEFORE UPDATE ON public.circadian_rhythm_sessions
  FOR EACH ROW EXECUTE FUNCTION update_circadian_updated_at();

CREATE TRIGGER update_circadian_nudging_recommendations_updated_at
  BEFORE UPDATE ON public.circadian_nudging_recommendations
  FOR EACH ROW EXECUTE FUNCTION update_circadian_updated_at();
