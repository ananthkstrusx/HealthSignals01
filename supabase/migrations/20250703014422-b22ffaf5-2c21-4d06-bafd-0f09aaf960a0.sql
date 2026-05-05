
-- Add missing columns to biomarker_reference_ranges table
ALTER TABLE public.biomarker_reference_ranges 
ADD COLUMN IF NOT EXISTS gender text DEFAULT 'all';
