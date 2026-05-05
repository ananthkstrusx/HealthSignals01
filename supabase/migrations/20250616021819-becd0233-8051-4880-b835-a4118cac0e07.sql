
-- Add missing age and weight columns to lab_calibration table
ALTER TABLE public.lab_calibration 
ADD COLUMN IF NOT EXISTS age numeric,
ADD COLUMN IF NOT EXISTS weight numeric,
ADD COLUMN IF NOT EXISTS height numeric;
