
-- 1. Table for adaptive therapy logs (audit trail with linkage to patient and plan)
CREATE TABLE IF NOT EXISTS public.adaptive_therapy_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL,
  session_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  previous_plan JSONB NOT NULL,
  new_plan JSONB NOT NULL,
  adjustment_reason TEXT NOT NULL,
  compliance_check TEXT NOT NULL,
  performed_by TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. Table for patient cognitive profiles (built from multimodal data)
CREATE TABLE IF NOT EXISTS public.patient_cognitive_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL,
  eeg_features JSONB,
  hrv_features JSONB,
  speech_features JSONB,
  biomarker_features JSONB,
  cognitive_profile JSONB NOT NULL,
  calibration_vector JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes for quick lookup by patient
CREATE INDEX IF NOT EXISTS idx_adaptive_therapy_logs_patient_id ON public.adaptive_therapy_logs(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_cognitive_profiles_patient_id ON public.patient_cognitive_profiles(patient_id);

-- Enable Row Level Security
ALTER TABLE public.adaptive_therapy_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_cognitive_profiles ENABLE ROW LEVEL SECURITY;

-- RLS: Patients and their care providers (future extension) have access
CREATE POLICY "Patients can view their adaptive therapy logs"
  ON public.adaptive_therapy_logs
  FOR SELECT USING (auth.uid() = patient_id);

CREATE POLICY "Patients can insert their adaptive therapy logs"
  ON public.adaptive_therapy_logs
  FOR INSERT WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Patients can view their cognitive profiles"
  ON public.patient_cognitive_profiles
  FOR SELECT USING (auth.uid() = patient_id);

CREATE POLICY "Patients can insert their cognitive profiles"
  ON public.patient_cognitive_profiles
  FOR INSERT WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Patients can update their cognitive profiles"
  ON public.patient_cognitive_profiles
  FOR UPDATE USING (auth.uid() = patient_id);

