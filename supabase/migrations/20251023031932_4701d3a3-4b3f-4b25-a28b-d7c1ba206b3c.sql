-- Drop existing indexes if they exist
DROP INDEX IF EXISTS public.idx_cognitive_results_user_id;
DROP INDEX IF EXISTS public.idx_cognitive_results_created_at;
DROP INDEX IF EXISTS public.idx_cognitive_composite_user_id;
DROP INDEX IF EXISTS public.idx_cognitive_composite_created_at;
DROP INDEX IF EXISTS public.idx_cognitive_composite_session;

-- Drop existing tables if they exist (to start fresh)
DROP TABLE IF EXISTS public.cognitive_composite_scores CASCADE;
DROP TABLE IF EXISTS public.cognitive_assessment_results CASCADE;

-- Drop existing function
DROP FUNCTION IF EXISTS public.is_physician_or_admin();

-- Create cognitive assessment results table
CREATE TABLE public.cognitive_assessment_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  test_type TEXT NOT NULL CHECK (test_type IN ('memory', 'attention', 'language', 'executive')),
  prompt TEXT NOT NULL,
  user_response TEXT NOT NULL,
  raw_score NUMERIC NOT NULL,
  normalized_score NUMERIC NOT NULL,
  strengths JSONB,
  concerns JSONB,
  clinical_interpretation TEXT,
  recommendations JSONB,
  metrics JSONB,
  response_latency_ms INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create cognitive composite scores table
CREATE TABLE public.cognitive_composite_scores (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  memory_index NUMERIC DEFAULT 0,
  attention_index NUMERIC DEFAULT 0,
  language_index NUMERIC DEFAULT 0,
  executive_index NUMERIC DEFAULT 0,
  composite_index NUMERIC NOT NULL,
  test_session_id UUID NOT NULL,
  clinician_validated BOOLEAN DEFAULT false,
  clinician_notes TEXT,
  clinician_override_score NUMERIC,
  validated_by UUID REFERENCES auth.users(id),
  validated_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.cognitive_assessment_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cognitive_composite_scores ENABLE ROW LEVEL SECURITY;

-- Helper function to check if user is physician or super_user
CREATE FUNCTION public.is_physician_or_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('physician', 'super_user')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- RLS Policies for cognitive_assessment_results

-- Patients can view their own results
CREATE POLICY "Users can view their own cognitive assessment results"
ON public.cognitive_assessment_results
FOR SELECT
USING (auth.uid() = user_id);

-- Patients can insert their own results
CREATE POLICY "Users can insert their own cognitive assessment results"
ON public.cognitive_assessment_results
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Physicians can view all results
CREATE POLICY "Physicians can view all cognitive assessment results"
ON public.cognitive_assessment_results
FOR SELECT
USING (public.is_physician_or_admin());

-- RLS Policies for cognitive_composite_scores

-- Patients can view their own composite scores
CREATE POLICY "Users can view their own cognitive composite scores"
ON public.cognitive_composite_scores
FOR SELECT
USING (auth.uid() = user_id);

-- Patients can insert their own composite scores
CREATE POLICY "Users can insert their own cognitive composite scores"
ON public.cognitive_composite_scores
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Physicians can view all composite scores
CREATE POLICY "Physicians can view all cognitive composite scores"
ON public.cognitive_composite_scores
FOR SELECT
USING (public.is_physician_or_admin());

-- Physicians can update composite scores (for validation)
CREATE POLICY "Physicians can validate cognitive composite scores"
ON public.cognitive_composite_scores
FOR UPDATE
USING (public.is_physician_or_admin())
WITH CHECK (public.is_physician_or_admin());

-- Create indexes for better query performance
CREATE INDEX idx_cognitive_results_user_id ON public.cognitive_assessment_results(user_id);
CREATE INDEX idx_cognitive_results_created_at ON public.cognitive_assessment_results(created_at DESC);
CREATE INDEX idx_cognitive_composite_user_id ON public.cognitive_composite_scores(user_id);
CREATE INDEX idx_cognitive_composite_created_at ON public.cognitive_composite_scores(created_at DESC);
CREATE INDEX idx_cognitive_composite_session ON public.cognitive_composite_scores(test_session_id);