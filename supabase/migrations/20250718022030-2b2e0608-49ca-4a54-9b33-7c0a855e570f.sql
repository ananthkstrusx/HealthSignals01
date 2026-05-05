
-- Add missing columns to synthetic_biomarker_training_data table
ALTER TABLE public.synthetic_biomarker_training_data 
ADD COLUMN IF NOT EXISTS ethnicity text,
ADD COLUMN IF NOT EXISTS fitzpatrick_type text,
ADD COLUMN IF NOT EXISTS age integer;

-- Update the table to enable real-time
ALTER TABLE public.synthetic_biomarker_training_data REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.synthetic_biomarker_training_data;
