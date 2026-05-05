-- Create ASD 360° screening system tables

-- ASD Sessions table
CREATE TABLE public.asd_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  session_name TEXT NOT NULL DEFAULT 'ASD 360° Screening',
  child_age INTEGER,
  child_gender TEXT,
  diagnosis_status TEXT NOT NULL CHECK (diagnosis_status IN ('diagnosed_asd', 'suspected_asd', 'undiagnosed', 'neurotypical')),
  session_status TEXT NOT NULL DEFAULT 'pending' CHECK (session_status IN ('pending', 'in_progress', 'completed', 'failed')),
  consent_given BOOLEAN NOT NULL DEFAULT false,
  consent_timestamp TIMESTAMP WITH TIME ZONE,
  consent_version TEXT,
  child_assent_given BOOLEAN DEFAULT false,
  retention_period INTEGER DEFAULT 365,
  privacy_level TEXT DEFAULT 'features_only' CHECK (privacy_level IN ('features_only', 'media_upload')),
  session_metadata JSONB NOT NULL DEFAULT '{}',
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- ASD Questionnaire Responses table
CREATE TABLE public.asd_questionnaire_responses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL,
  questionnaire_type TEXT NOT NULL CHECK (questionnaire_type IN ('m_chat_r', 'srs_2_short', 'rbs_r')),
  responses JSONB NOT NULL DEFAULT '{}',
  total_score INTEGER,
  risk_level TEXT CHECK (risk_level IN ('low', 'moderate', 'high')),
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- ASD Observer Inputs table
CREATE TABLE public.asd_observer_inputs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL,
  observer_type TEXT NOT NULL CHECK (observer_type IN ('parent', 'caregiver', 'clinician')),
  observation_type TEXT NOT NULL CHECK (observation_type IN ('name_response', 'social_engagement', 'repetitive_behaviors', 'communication', 'sensory_responses')),
  observed_behaviors JSONB NOT NULL DEFAULT '{}',
  behavior_frequency TEXT CHECK (behavior_frequency IN ('never', 'rarely', 'sometimes', 'often', 'always')),
  behavior_intensity TEXT CHECK (behavior_intensity IN ('mild', 'moderate', 'severe')),
  observation_timestamp TIMESTAMP WITH TIME ZONE DEFAULT now(),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- ASD Feature Summaries table
CREATE TABLE public.asd_feature_summaries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL,
  modality TEXT NOT NULL CHECK (modality IN ('video_face', 'video_body', 'video_hands', 'gait', 'audio', 'rppg')),
  features JSONB NOT NULL DEFAULT '{}',
  quality_score NUMERIC(5,3),
  artifact_flags JSONB DEFAULT '{}',
  processing_metadata JSONB DEFAULT '{}',
  feature_timestamps JSONB DEFAULT '{}',
  confidence_score NUMERIC(5,3),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- ASD Fusion Results table
CREATE TABLE public.asd_fusion_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL,
  risk_score NUMERIC(5,3) NOT NULL,
  risk_tier TEXT NOT NULL CHECK (risk_tier IN ('low', 'moderate', 'high', 'very_high')),
  behavior_detections JSONB NOT NULL DEFAULT '{}',
  top_risk_drivers JSONB NOT NULL DEFAULT '[]',
  model_explanations JSONB NOT NULL DEFAULT '{}',
  shap_values JSONB DEFAULT '{}',
  behavioral_timestamps JSONB DEFAULT '{}',
  multimodal_confidence NUMERIC(5,3),
  ai_model_version TEXT DEFAULT '1.0',
  fusion_metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- ASD Reports table
CREATE TABLE public.asd_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL,
  report_type TEXT NOT NULL CHECK (report_type IN ('clinician', 'caregiver', 'triage')),
  report_content JSONB NOT NULL DEFAULT '{}',
  llm_generated_summary TEXT,
  recommendations JSONB DEFAULT '[]',
  referral_guidance JSONB DEFAULT '{}',
  report_status TEXT DEFAULT 'generated' CHECK (report_status IN ('generating', 'generated', 'reviewed', 'finalized')),
  generated_by TEXT DEFAULT 'ai_system',
  reviewed_by UUID,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add foreign key constraints
ALTER TABLE public.asd_questionnaire_responses 
ADD CONSTRAINT fk_asd_questionnaire_session 
FOREIGN KEY (session_id) REFERENCES public.asd_sessions(id) ON DELETE CASCADE;

ALTER TABLE public.asd_observer_inputs 
ADD CONSTRAINT fk_asd_observer_session 
FOREIGN KEY (session_id) REFERENCES public.asd_sessions(id) ON DELETE CASCADE;

ALTER TABLE public.asd_feature_summaries 
ADD CONSTRAINT fk_asd_features_session 
FOREIGN KEY (session_id) REFERENCES public.asd_sessions(id) ON DELETE CASCADE;

ALTER TABLE public.asd_fusion_results 
ADD CONSTRAINT fk_asd_fusion_session 
FOREIGN KEY (session_id) REFERENCES public.asd_sessions(id) ON DELETE CASCADE;

ALTER TABLE public.asd_reports 
ADD CONSTRAINT fk_asd_reports_session 
FOREIGN KEY (session_id) REFERENCES public.asd_sessions(id) ON DELETE CASCADE;

-- Enable RLS on all tables
ALTER TABLE public.asd_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asd_questionnaire_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asd_observer_inputs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asd_feature_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asd_fusion_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asd_reports ENABLE ROW LEVEL SECURITY;

-- RLS Policies for asd_sessions
CREATE POLICY "Users can create their own ASD sessions" 
ON public.asd_sessions 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own ASD sessions" 
ON public.asd_sessions 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own ASD sessions" 
ON public.asd_sessions 
FOR UPDATE 
USING (auth.uid() = user_id);

-- RLS Policies for asd_questionnaire_responses
CREATE POLICY "Users can create questionnaire responses for their sessions" 
ON public.asd_questionnaire_responses 
FOR INSERT 
WITH CHECK (EXISTS (
  SELECT 1 FROM public.asd_sessions 
  WHERE id = asd_questionnaire_responses.session_id 
  AND user_id = auth.uid()
));

CREATE POLICY "Users can view questionnaire responses for their sessions" 
ON public.asd_questionnaire_responses 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.asd_sessions 
  WHERE id = asd_questionnaire_responses.session_id 
  AND user_id = auth.uid()
));

-- RLS Policies for asd_observer_inputs
CREATE POLICY "Users can create observer inputs for their sessions" 
ON public.asd_observer_inputs 
FOR INSERT 
WITH CHECK (EXISTS (
  SELECT 1 FROM public.asd_sessions 
  WHERE id = asd_observer_inputs.session_id 
  AND user_id = auth.uid()
));

CREATE POLICY "Users can view observer inputs for their sessions" 
ON public.asd_observer_inputs 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.asd_sessions 
  WHERE id = asd_observer_inputs.session_id 
  AND user_id = auth.uid()
));

-- RLS Policies for asd_feature_summaries
CREATE POLICY "Users can create feature summaries for their sessions" 
ON public.asd_feature_summaries 
FOR INSERT 
WITH CHECK (EXISTS (
  SELECT 1 FROM public.asd_sessions 
  WHERE id = asd_feature_summaries.session_id 
  AND user_id = auth.uid()
));

CREATE POLICY "Users can view feature summaries for their sessions" 
ON public.asd_feature_summaries 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.asd_sessions 
  WHERE id = asd_feature_summaries.session_id 
  AND user_id = auth.uid()
));

-- RLS Policies for asd_fusion_results
CREATE POLICY "Users can create fusion results for their sessions" 
ON public.asd_fusion_results 
FOR INSERT 
WITH CHECK (EXISTS (
  SELECT 1 FROM public.asd_sessions 
  WHERE id = asd_fusion_results.session_id 
  AND user_id = auth.uid()
));

CREATE POLICY "Users can view fusion results for their sessions" 
ON public.asd_fusion_results 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.asd_sessions 
  WHERE id = asd_fusion_results.session_id 
  AND user_id = auth.uid()
));

-- RLS Policies for asd_reports
CREATE POLICY "Users can create reports for their sessions" 
ON public.asd_reports 
FOR INSERT 
WITH CHECK (EXISTS (
  SELECT 1 FROM public.asd_sessions 
  WHERE id = asd_reports.session_id 
  AND user_id = auth.uid()
));

CREATE POLICY "Users can view reports for their sessions" 
ON public.asd_reports 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.asd_sessions 
  WHERE id = asd_reports.session_id 
  AND user_id = auth.uid()
));

CREATE POLICY "Users can update reports for their sessions" 
ON public.asd_reports 
FOR UPDATE 
USING (EXISTS (
  SELECT 1 FROM public.asd_sessions 
  WHERE id = asd_reports.session_id 
  AND user_id = auth.uid()
));

-- Create indexes for better performance
CREATE INDEX idx_asd_sessions_user_id ON public.asd_sessions(user_id);
CREATE INDEX idx_asd_sessions_status ON public.asd_sessions(session_status);
CREATE INDEX idx_asd_questionnaire_session_id ON public.asd_questionnaire_responses(session_id);
CREATE INDEX idx_asd_observer_session_id ON public.asd_observer_inputs(session_id);
CREATE INDEX idx_asd_features_session_id ON public.asd_feature_summaries(session_id);
CREATE INDEX idx_asd_fusion_session_id ON public.asd_fusion_results(session_id);
CREATE INDEX idx_asd_reports_session_id ON public.asd_reports(session_id);

-- Create triggers for updated_at timestamps
CREATE TRIGGER update_asd_sessions_updated_at
BEFORE UPDATE ON public.asd_sessions
FOR EACH ROW
EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_asd_fusion_results_updated_at
BEFORE UPDATE ON public.asd_fusion_results
FOR EACH ROW
EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_asd_reports_updated_at
BEFORE UPDATE ON public.asd_reports
FOR EACH ROW
EXECUTE FUNCTION public.update_modified_column();