-- AI Cognitive Assessment (CAS++) Module Database Schema

-- Create enum types
CREATE TYPE cognitive_domain AS ENUM (
  'memory',
  'attention',
  'executive_function',
  'language',
  'visuospatial',
  'processing_speed'
);

CREATE TYPE assessment_status AS ENUM (
  'pending',
  'in_progress',
  'completed',
  'validated',
  'archived'
);

CREATE TYPE question_modality AS ENUM (
  'text',
  'audio',
  'visual',
  'interactive',
  'multimodal'
);

-- Main cognitive assessments table
CREATE TABLE public.ai_cognitive_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  session_id UUID,
  status assessment_status DEFAULT 'pending',
  
  -- Multimodal fusion inputs
  domain_scores JSONB DEFAULT '{}',
  behavioral_vector JSONB DEFAULT '{}',
  neuropsychiatry_vector JSONB DEFAULT '{}',
  biomarker_vector JSONB DEFAULT '{}',
  
  -- CAS++ computed scores
  cas_plus_plus NUMERIC,
  confidence_score NUMERIC,
  interpretation_band TEXT,
  top_contributors JSONB DEFAULT '[]',
  
  -- Clinician validation
  clinician_validated BOOLEAN DEFAULT false,
  clinician_user_id UUID,
  clinician_notes TEXT,
  clinician_override_score NUMERIC,
  validation_timestamp TIMESTAMPTZ,
  
  -- Metadata
  assessment_duration_seconds INTEGER,
  adaptive_difficulty_level NUMERIC DEFAULT 0,
  cultural_context TEXT DEFAULT 'en-US',
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Adaptive cognitive questions
CREATE TABLE public.cognitive_assessment_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID REFERENCES public.ai_cognitive_assessments(id) ON DELETE CASCADE,
  
  item_id TEXT NOT NULL,
  domain cognitive_domain NOT NULL,
  difficulty NUMERIC,
  question_text TEXT NOT NULL,
  response_type TEXT,
  modality question_modality DEFAULT 'text',
  
  -- Adaptive parameters
  est_time_seconds INTEGER,
  adapted_for_anxiety BOOLEAN DEFAULT false,
  adapted_for_biomarkers BOOLEAN DEFAULT false,
  
  -- Question metadata
  correct_answer JSONB,
  distractors JSONB,
  scoring_rubric JSONB,
  
  sequence_order INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- User responses to questions
CREATE TABLE public.cognitive_assessment_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID REFERENCES public.ai_cognitive_assessments(id) ON DELETE CASCADE,
  question_id UUID REFERENCES public.cognitive_assessment_questions(id) ON DELETE CASCADE,
  
  user_response JSONB NOT NULL,
  response_time_ms INTEGER,
  
  -- Scoring
  correctness_score NUMERIC,
  partial_credit NUMERIC,
  confidence NUMERIC,
  error_type TEXT,
  
  -- Behavioral signals captured during response
  speech_features JSONB,
  gaze_features JSONB,
  motor_features JSONB,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Domain-specific scores
CREATE TABLE public.cognitive_domain_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID REFERENCES public.ai_cognitive_assessments(id) ON DELETE CASCADE,
  
  domain cognitive_domain NOT NULL,
  theta_score NUMERIC,
  standard_error NUMERIC,
  num_items INTEGER,
  avg_difficulty NUMERIC,
  
  -- Domain-specific behavioral correlates
  domain_behavioral_stability NUMERIC,
  domain_neuropsych_influence NUMERIC,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Fusion computation results
CREATE TABLE public.cognitive_fusion_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID REFERENCES public.ai_cognitive_assessments(id) ON DELETE CASCADE,
  
  -- Fusion weights used
  alpha_cognitive NUMERIC DEFAULT 0.35,
  beta_behavioral NUMERIC DEFAULT 0.15,
  gamma_neuropsych NUMERIC DEFAULT 0.25,
  lambda_biomarker NUMERIC DEFAULT 0.20,
  delta_clinician NUMERIC DEFAULT 0.05,
  
  -- Intermediate fusion vectors
  feature_vector JSONB,
  clinician_corrected_vector JSONB,
  
  -- Explainability
  cognitive_weight_map JSONB,
  biocognitive_overlay JSONB,
  neurobehavioral_contribution JSONB,
  explainability_narrative TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Longitudinal tracking
CREATE TABLE public.cognitive_longitudinal_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  assessment_id UUID REFERENCES public.ai_cognitive_assessments(id) ON DELETE CASCADE,
  
  previous_cas_score NUMERIC,
  current_cas_score NUMERIC,
  drift_magnitude NUMERIC,
  drift_detected BOOLEAN DEFAULT false,
  probable_cause TEXT,
  
  biomarker_trends JSONB,
  neuropsych_trends JSONB,
  recommendation TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_ai_cognitive_assessments_user_id ON public.ai_cognitive_assessments(user_id);
CREATE INDEX idx_ai_cognitive_assessments_status ON public.ai_cognitive_assessments(status);
CREATE INDEX idx_cognitive_questions_assessment ON public.cognitive_assessment_questions(assessment_id);
CREATE INDEX idx_cognitive_responses_assessment ON public.cognitive_assessment_responses(assessment_id);
CREATE INDEX idx_cognitive_domain_scores_assessment ON public.cognitive_domain_scores(assessment_id);
CREATE INDEX idx_cognitive_longitudinal_user ON public.cognitive_longitudinal_tracking(user_id);

-- RLS Policies
ALTER TABLE public.ai_cognitive_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cognitive_assessment_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cognitive_assessment_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cognitive_domain_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cognitive_fusion_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cognitive_longitudinal_tracking ENABLE ROW LEVEL SECURITY;

-- Users can view their own assessments
CREATE POLICY "Users can view own cognitive assessments"
ON public.ai_cognitive_assessments FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own assessments
CREATE POLICY "Users can create own cognitive assessments"
ON public.ai_cognitive_assessments FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own assessments
CREATE POLICY "Users can update own cognitive assessments"
ON public.ai_cognitive_assessments FOR UPDATE
USING (auth.uid() = user_id);

-- Clinicians can view assessments for their patients (with consent)
CREATE POLICY "Clinicians can view patient assessments with consent"
ON public.ai_cognitive_assessments FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.patient_consents pc
    WHERE pc.patient_id = ai_cognitive_assessments.user_id
    AND pc.granted_to_user_id = auth.uid()
    AND pc.status = 'active'
    AND (pc.valid_until IS NULL OR pc.valid_until > now())
  )
);

-- Clinicians can validate assessments
CREATE POLICY "Clinicians can validate assessments"
ON public.ai_cognitive_assessments FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.patient_consents pc
    WHERE pc.patient_id = ai_cognitive_assessments.user_id
    AND pc.granted_to_user_id = auth.uid()
    AND pc.status = 'active'
  )
);

-- Questions policies
CREATE POLICY "Users can view questions for their assessments"
ON public.cognitive_assessment_questions FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.ai_cognitive_assessments a
    WHERE a.id = cognitive_assessment_questions.assessment_id
    AND a.user_id = auth.uid()
  )
);

CREATE POLICY "Users can create questions for their assessments"
ON public.cognitive_assessment_questions FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.ai_cognitive_assessments a
    WHERE a.id = cognitive_assessment_questions.assessment_id
    AND a.user_id = auth.uid()
  )
);

-- Responses policies
CREATE POLICY "Users can view responses for their assessments"
ON public.cognitive_assessment_responses FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.ai_cognitive_assessments a
    WHERE a.id = cognitive_assessment_responses.assessment_id
    AND a.user_id = auth.uid()
  )
);

CREATE POLICY "Users can create responses"
ON public.cognitive_assessment_responses FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.ai_cognitive_assessments a
    WHERE a.id = cognitive_assessment_responses.assessment_id
    AND a.user_id = auth.uid()
  )
);

-- Domain scores policies
CREATE POLICY "Users can view domain scores"
ON public.cognitive_domain_scores FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.ai_cognitive_assessments a
    WHERE a.id = cognitive_domain_scores.assessment_id
    AND a.user_id = auth.uid()
  )
);

CREATE POLICY "System can create domain scores"
ON public.cognitive_domain_scores FOR INSERT
WITH CHECK (true);

-- Fusion results policies
CREATE POLICY "Users can view fusion results"
ON public.cognitive_fusion_results FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.ai_cognitive_assessments a
    WHERE a.id = cognitive_fusion_results.assessment_id
    AND a.user_id = auth.uid()
  )
);

CREATE POLICY "System can create fusion results"
ON public.cognitive_fusion_results FOR INSERT
WITH CHECK (true);

-- Longitudinal tracking policies
CREATE POLICY "Users can view own longitudinal tracking"
ON public.cognitive_longitudinal_tracking FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "System can create longitudinal tracking"
ON public.cognitive_longitudinal_tracking FOR INSERT
WITH CHECK (true);

-- Update timestamp trigger
CREATE OR REPLACE FUNCTION update_cognitive_assessments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER update_ai_cognitive_assessments_updated_at
BEFORE UPDATE ON public.ai_cognitive_assessments
FOR EACH ROW
EXECUTE FUNCTION update_cognitive_assessments_updated_at();