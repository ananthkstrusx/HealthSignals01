-- Add columns to store raw (uncalibrated) biomarker data for research and variance analysis
ALTER TABLE public.ai_biomarker_readings
ADD COLUMN IF NOT EXISTS biomarkers_raw jsonb DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS vitals_raw jsonb DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS calibration_metadata jsonb DEFAULT '{}'::jsonb;

-- Add index for variance analysis queries
CREATE INDEX IF NOT EXISTS idx_ai_biomarker_readings_scan_date 
ON public.ai_biomarker_readings(user_id, scan_date DESC);

-- Add comments for clarity
COMMENT ON COLUMN public.ai_biomarker_readings.biomarkers_raw IS 'Raw uncalibrated biomarker values for research and variance analysis';
COMMENT ON COLUMN public.ai_biomarker_readings.vitals_raw IS 'Raw uncalibrated vital signs for research and variance analysis';
COMMENT ON COLUMN public.ai_biomarker_readings.calibration_metadata IS 'Metadata about calibration parameters used (Fitzpatrick, demographics, etc.)';