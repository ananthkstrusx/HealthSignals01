
-- Add missing age range columns to biomarker_reference_ranges table
ALTER TABLE public.biomarker_reference_ranges 
ADD COLUMN IF NOT EXISTS age_range_min integer,
ADD COLUMN IF NOT EXISTS age_range_max integer;
