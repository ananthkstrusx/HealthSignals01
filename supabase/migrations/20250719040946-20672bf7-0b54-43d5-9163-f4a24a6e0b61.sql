
-- Create cognitive assessment questions table
CREATE TABLE public.cognitive_assessment_questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'multiple_choice',
  category TEXT NOT NULL DEFAULT 'general',
  difficulty_level TEXT NOT NULL DEFAULT 'medium',
  language_code TEXT NOT NULL DEFAULT 'en',
  options JSONB DEFAULT '[]'::jsonb,
  correct_answer TEXT,
  scoring_weight INTEGER DEFAULT 1,
  metadata JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user assessment sessions table
CREATE TABLE public.user_assessment_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  session_type TEXT NOT NULL DEFAULT 'multimodal',
  session_status TEXT NOT NULL DEFAULT 'active',
  session_data JSONB DEFAULT '{}'::jsonb,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create multimodal assessment results table
CREATE TABLE public.multimodal_assessment_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  session_id UUID REFERENCES public.user_assessment_sessions(id),
  assessment_type TEXT NOT NULL,
  results_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  confidence_score NUMERIC,
  processing_metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies
ALTER TABLE public.cognitive_assessment_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_assessment_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.multimodal_assessment_results ENABLE ROW LEVEL SECURITY;

-- Policies for cognitive_assessment_questions (public read, admin write)
CREATE POLICY "Anyone can view active questions" 
ON public.cognitive_assessment_questions 
FOR SELECT 
USING (is_active = true);

CREATE POLICY "Admins can manage questions" 
ON public.cognitive_assessment_questions 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM public.profiles 
  WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
));

-- Policies for user_assessment_sessions
CREATE POLICY "Users can create their own sessions" 
ON public.user_assessment_sessions 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own sessions" 
ON public.user_assessment_sessions 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions" 
ON public.user_assessment_sessions 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Policies for multimodal_assessment_results
CREATE POLICY "Users can create their own results" 
ON public.multimodal_assessment_results 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own results" 
ON public.multimodal_assessment_results 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own results" 
ON public.multimodal_assessment_results 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Add update triggers
CREATE TRIGGER update_cognitive_assessment_questions_updated_at
  BEFORE UPDATE ON public.cognitive_assessment_questions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_cognitive_assessment_questions_updated_at();

CREATE TRIGGER update_user_assessment_sessions_updated_at
  BEFORE UPDATE ON public.user_assessment_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_user_assessment_sessions_updated_at();

CREATE TRIGGER update_multimodal_assessment_results_updated_at
  BEFORE UPDATE ON public.multimodal_assessment_results
  FOR EACH ROW
  EXECUTE FUNCTION public.update_multimodal_assessment_results_updated_at();
