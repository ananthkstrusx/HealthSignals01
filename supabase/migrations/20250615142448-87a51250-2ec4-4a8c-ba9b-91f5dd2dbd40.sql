
-- Create table for neuropsychiatry AI summaries

CREATE TABLE IF NOT EXISTS public.ai_neuropsychiatry_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL,
  age INTEGER NOT NULL,
  gender TEXT,
  cli NUMERIC,
  esi NUMERIC,
  ssi NUMERIC,
  fmi NUMERIC,
  nprs NUMERIC,
  diagnosis TEXT,
  recommended_therapy TEXT[], -- This is a string array
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Index for quick lookup by patient
CREATE INDEX IF NOT EXISTS idx_ai_neuropsychiatry_patient_id ON public.ai_neuropsychiatry_summaries(patient_id);

-- Enable Row Level Security
ALTER TABLE public.ai_neuropsychiatry_summaries ENABLE ROW LEVEL SECURITY;

-- Allow patients (and their care team in the future) to view/insert/update their own summaries

CREATE POLICY "Patients can view their neuropsychiatry summaries"
  ON public.ai_neuropsychiatry_summaries
  FOR SELECT
  USING (auth.uid() = patient_id);

CREATE POLICY "Patients can insert their neuropsychiatry summaries"
  ON public.ai_neuropsychiatry_summaries
  FOR INSERT
  WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Patients can update their neuropsychiatry summaries"
  ON public.ai_neuropsychiatry_summaries
  FOR UPDATE
  USING (auth.uid() = patient_id);

