
-- Add confidence_score column to ai_biomarker_readings table if it doesn't exist
-- Also add scan_duration column to track how long each scan took
ALTER TABLE public.ai_biomarker_readings 
ADD COLUMN IF NOT EXISTS scan_duration integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS od_values jsonb DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS proprietary_formulae jsonb DEFAULT '{}'::jsonb;

-- Update the table to ensure confidence_score has proper constraints
ALTER TABLE public.ai_biomarker_readings 
ADD CONSTRAINT confidence_score_range CHECK (confidence_score >= 0 AND confidence_score <= 100);
