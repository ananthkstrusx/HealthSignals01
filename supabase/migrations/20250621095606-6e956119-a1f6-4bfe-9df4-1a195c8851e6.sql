
-- Add the missing synthetic_profile column to ai_biomarker_readings table
ALTER TABLE public.ai_biomarker_readings 
ADD COLUMN synthetic_profile jsonb DEFAULT '{}'::jsonb;

-- Update the column to be more descriptive for synthetic data tracking
COMMENT ON COLUMN public.ai_biomarker_readings.synthetic_profile IS 'Stores synthetic data generation metadata and profile information';
