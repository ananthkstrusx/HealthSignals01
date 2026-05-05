
-- Create table for storing comprehensive neuropsychiatric assessment data
CREATE TABLE IF NOT EXISTS public.neuropsychiatric_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assessment_type TEXT NOT NULL DEFAULT 'manual_entry',
  assessment_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  -- EEG Data with explanations
  eeg_theta_electrodes NUMERIC[] DEFAULT ARRAY[0,0,0,0], -- Power in theta band (4-7 Hz) for 4 electrodes in µV²
  eeg_alpha_electrodes NUMERIC[] DEFAULT ARRAY[0,0,0,0], -- Power in alpha band (8-12 Hz) for 4 electrodes in µV²
  eeg_beta_electrodes NUMERIC[] DEFAULT ARRAY[0,0,0,0],  -- Power in beta band (13-30 Hz) for 4 electrodes in µV²
  eeg_notes TEXT,
  
  -- ECG/HRV Data with explanations
  ecg_lf_power NUMERIC DEFAULT 0, -- Low frequency power in ms²
  ecg_hf_power NUMERIC DEFAULT 0, -- High frequency power in ms²
  ecg_sdnn NUMERIC DEFAULT 0,     -- Standard deviation of NN intervals in ms
  ecg_notes TEXT,
  
  -- Speech Analysis Data
  speech_negative_words INTEGER DEFAULT 0, -- Count of negative sentiment words
  speech_total_words INTEGER DEFAULT 0,    -- Total word count in speech sample
  speech_rate NUMERIC DEFAULT 0,           -- Words per minute
  speech_sample_duration NUMERIC,          -- Duration of speech sample in seconds
  speech_notes TEXT,
  
  -- Facial Expression Data
  facial_delta_fau NUMERIC[] DEFAULT ARRAY[0,0,0], -- Change in facial action units intensity
  facial_baseline_fau NUMERIC[] DEFAULT ARRAY[0,0,0], -- Baseline facial action units intensity
  facial_notes TEXT,
  
  -- Assessment Weights and Configuration
  weight_cli NUMERIC DEFAULT 1, -- Cognitive Load Index weight
  weight_esi NUMERIC DEFAULT 1, -- Emotional State Index weight
  weight_ssi NUMERIC DEFAULT 1, -- Speech Sentiment Index weight
  weight_fmi NUMERIC DEFAULT 1, -- Facial Micro-Expression Index weight
  
  -- Calculated Indices (computed from above data)
  cli_score NUMERIC, -- Cognitive Load Index
  esi_score NUMERIC, -- Emotional State Index
  ssi_score NUMERIC, -- Speech Sentiment Index
  fmi_score NUMERIC, -- Facial Micro-Expression Index
  nprs_score NUMERIC, -- Neuropsychiatric Risk Score
  
  -- Clinical Context
  clinical_notes TEXT,
  assessor_id UUID, -- ID of medical team member who performed assessment
  assessment_context TEXT, -- Context of assessment (routine, follow-up, etc.)
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.neuropsychiatric_assessments ENABLE ROW LEVEL SECURITY;

-- Patients can view and manage their own assessments
CREATE POLICY "Patients can view their own neuropsychiatric assessments"
  ON public.neuropsychiatric_assessments
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Patients can insert their own neuropsychiatric assessments"
  ON public.neuropsychiatric_assessments
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Patients can update their own neuropsychiatric assessments"
  ON public.neuropsychiatric_assessments
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Medical team can view all assessments and insert for patients
CREATE POLICY "Medical team can view all neuropsychiatric assessments"
  ON public.neuropsychiatric_assessments
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('org_admin', 'super_user')
    )
  );

CREATE POLICY "Medical team can insert assessments for patients"
  ON public.neuropsychiatric_assessments
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('org_admin', 'super_user')
    )
  );

CREATE POLICY "Medical team can update all assessments"
  ON public.neuropsychiatric_assessments
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('org_admin', 'super_user')
    )
  );

-- Update trigger
CREATE OR REPLACE FUNCTION public.update_neuropsychiatric_assessments_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_neuropsychiatric_assessments
  BEFORE UPDATE ON public.neuropsychiatric_assessments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_neuropsychiatric_assessments_updated_at();
