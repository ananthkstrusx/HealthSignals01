
-- Add research_biomarkers column to ai_biomarker_readings table
ALTER TABLE public.ai_biomarker_readings 
ADD COLUMN IF NOT EXISTS research_biomarkers jsonb DEFAULT '{}'::jsonb;

-- Update the table comment to reflect the new column
COMMENT ON COLUMN public.ai_biomarker_readings.research_biomarkers IS 'Research biomarkers from multimodal fusion and composite indices';

-- Create an index for better query performance on research biomarkers
CREATE INDEX IF NOT EXISTS idx_ai_biomarker_readings_research_biomarkers 
ON public.ai_biomarker_readings USING gin (research_biomarkers);
