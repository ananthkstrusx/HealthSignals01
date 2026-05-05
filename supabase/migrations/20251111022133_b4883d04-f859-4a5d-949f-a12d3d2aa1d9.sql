-- Add notes column to symptom_assessments_prescreening table
ALTER TABLE public.symptom_assessments_prescreening
ADD COLUMN IF NOT EXISTS notes text;