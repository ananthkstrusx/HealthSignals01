-- Add unique constraint for user_id + biomarker_type to support upsert
ALTER TABLE public.biomarker_calibration_settings 
ADD CONSTRAINT biomarker_calibration_settings_user_biomarker_unique 
UNIQUE (user_id, biomarker_type);