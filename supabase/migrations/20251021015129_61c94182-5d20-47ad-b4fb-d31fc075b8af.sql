-- Create comprehensive neuropsych assessments table
CREATE TABLE IF NOT EXISTS public.neuropsych_assessments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  assessment_type TEXT NOT NULL CHECK (assessment_type IN ('facial', 'speech', 'eeg', 'multimodal')),
  assessment_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  
  -- Facial/VitalFusion data
  facial_data JSONB,
  rppg_data JSONB,
  emotion_map JSONB,
  
  -- Speech data
  speech_audio_url TEXT,
  speech_transcript TEXT,
  speech_analysis JSONB,
  
  -- EEG data
  eeg_data_url TEXT,
  eeg_analysis JSONB,
  
  -- AI-derived scores
  mood_score DECIMAL(5,2),
  cognitive_load DECIMAL(5,2),
  focus_index DECIMAL(5,2),
  anxiety_score DECIMAL(5,2),
  depression_score DECIMAL(5,2),
  
  -- LLM analysis results
  llm_clinical_summary TEXT,
  llm_patient_summary TEXT,
  llm_confidence DECIMAL(5,2),
  llm_models_used TEXT[],
  
  -- Clinician interaction
  clinician_notes TEXT,
  clinician_approved BOOLEAN DEFAULT false,
  clinician_approved_at TIMESTAMP WITH TIME ZONE,
  clinician_approved_by UUID REFERENCES auth.users(id),
  
  -- Metadata
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'analyzed', 'approved', 'archived')),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create audit log table for compliance
CREATE TABLE IF NOT EXISTS public.neuropsych_audit_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assessment_id UUID REFERENCES public.neuropsych_assessments(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('create', 'update', 'delete', 'approve', 'view', 'export')),
  details JSONB DEFAULT '{}'::jsonb,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create clinician notes table
CREATE TABLE IF NOT EXISTS public.neuropsych_clinician_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  assessment_id UUID NOT NULL REFERENCES public.neuropsych_assessments(id) ON DELETE CASCADE,
  clinician_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  note_type TEXT CHECK (note_type IN ('observation', 'diagnosis', 'treatment', 'follow_up')),
  note_content TEXT NOT NULL,
  is_private BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.neuropsych_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.neuropsych_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.neuropsych_clinician_notes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for assessments
CREATE POLICY "Users can view their own assessments"
  ON public.neuropsych_assessments
  FOR SELECT
  USING (auth.uid() = user_id OR auth.uid() = patient_id);

CREATE POLICY "Users can create assessments"
  ON public.neuropsych_assessments
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own assessments"
  ON public.neuropsych_assessments
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own assessments"
  ON public.neuropsych_assessments
  FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for audit logs
CREATE POLICY "Users can view their own audit logs"
  ON public.neuropsych_audit_logs
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "System can insert audit logs"
  ON public.neuropsych_audit_logs
  FOR INSERT
  WITH CHECK (true);

-- RLS Policies for clinician notes
CREATE POLICY "Clinicians can view notes for their assessments"
  ON public.neuropsych_clinician_notes
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.neuropsych_assessments
      WHERE id = assessment_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Clinicians can create notes"
  ON public.neuropsych_clinician_notes
  FOR INSERT
  WITH CHECK (auth.uid() = clinician_id);

CREATE POLICY "Clinicians can update their own notes"
  ON public.neuropsych_clinician_notes
  FOR UPDATE
  USING (auth.uid() = clinician_id);

-- Create indexes for performance
CREATE INDEX idx_neuropsych_assessments_user_id ON public.neuropsych_assessments(user_id);
CREATE INDEX idx_neuropsych_assessments_patient_id ON public.neuropsych_assessments(patient_id);
CREATE INDEX idx_neuropsych_assessments_type ON public.neuropsych_assessments(assessment_type);
CREATE INDEX idx_neuropsych_assessments_date ON public.neuropsych_assessments(assessment_date DESC);
CREATE INDEX idx_neuropsych_audit_logs_user_id ON public.neuropsych_audit_logs(user_id);
CREATE INDEX idx_neuropsych_audit_logs_assessment_id ON public.neuropsych_audit_logs(assessment_id);
CREATE INDEX idx_neuropsych_clinician_notes_assessment_id ON public.neuropsych_clinician_notes(assessment_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_neuropsych_assessments_updated_at
  BEFORE UPDATE ON public.neuropsych_assessments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_neuropsych_clinician_notes_updated_at
  BEFORE UPDATE ON public.neuropsych_clinician_notes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to log assessment actions automatically
CREATE OR REPLACE FUNCTION public.log_assessment_action()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.neuropsych_audit_logs (
    user_id,
    assessment_id,
    action,
    action_type,
    details
  ) VALUES (
    COALESCE(NEW.user_id, OLD.user_id),
    COALESCE(NEW.id, OLD.id),
    CASE TG_OP
      WHEN 'INSERT' THEN 'Assessment created'
      WHEN 'UPDATE' THEN 'Assessment updated'
      WHEN 'DELETE' THEN 'Assessment deleted'
    END,
    LOWER(TG_OP::TEXT),
    jsonb_build_object(
      'operation', TG_OP,
      'table', TG_TABLE_NAME,
      'timestamp', now()
    )
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Attach audit trigger to assessments
CREATE TRIGGER audit_neuropsych_assessments
  AFTER INSERT OR UPDATE OR DELETE ON public.neuropsych_assessments
  FOR EACH ROW
  EXECUTE FUNCTION public.log_assessment_action();