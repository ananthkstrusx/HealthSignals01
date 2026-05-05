
-- Add missing metadata column to symptom_analysis_history table
ALTER TABLE public.symptom_analysis_history 
ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb;

-- Add missing columns to symptom_assessments table for enhanced PyTorch Medalpaca support
ALTER TABLE public.symptom_assessments 
ADD COLUMN IF NOT EXISTS emergency_indicators text[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS self_care_guidance text[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS when_to_seek_care text[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS prevention_tips text[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb;
