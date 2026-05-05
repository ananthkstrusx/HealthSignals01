-- Remove foreign key constraint from participant_scans.biomarker_reading_id
-- This allows flexibility for both legacy VitalFusion scans and new AcuVital scans
-- The application code handles the correct table lookups based on scan type

ALTER TABLE public.participant_scans 
DROP CONSTRAINT IF EXISTS participant_scans_biomarker_reading_id_fkey;

-- Make biomarker_reading_id nullable to handle edge cases
ALTER TABLE public.participant_scans 
ALTER COLUMN biomarker_reading_id DROP NOT NULL;