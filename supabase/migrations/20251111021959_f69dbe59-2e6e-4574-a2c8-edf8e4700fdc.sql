-- Add missing columns to symptom_assessments_prescreening table
ALTER TABLE public.symptom_assessments_prescreening
ADD COLUMN IF NOT EXISTS copd_symptoms text,
ADD COLUMN IF NOT EXISTS ckd_symptoms text,
ADD COLUMN IF NOT EXISTS urgency_level text CHECK (urgency_level IN ('low', 'medium', 'high'));