-- Drop the legacy ai_biomarker_readings table
-- All data has been migrated to acuvital_scans + acuvital_outputs

-- First, drop any triggers on the table
DROP TRIGGER IF EXISTS monitor_biomarker_access ON public.ai_biomarker_readings;

-- Drop the table
DROP TABLE IF EXISTS public.ai_biomarker_readings CASCADE;

-- Add a comment to document the migration
COMMENT ON TABLE public.acuvital_scans IS 'Primary scan storage - migrated from ai_biomarker_readings. Contains scan metadata, timestamps, and signal quality scores.';
COMMENT ON TABLE public.acuvital_outputs IS 'Per-metric outputs from AcuVital scans - migrated from ai_biomarker_readings vitals/biomarkers JSONB fields.';