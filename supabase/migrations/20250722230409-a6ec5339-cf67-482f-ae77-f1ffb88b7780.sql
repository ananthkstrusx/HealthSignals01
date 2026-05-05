
-- Add missing columns to synthetic_biomarker_training_data table for hypertension ML training
ALTER TABLE public.synthetic_biomarker_training_data 
ADD COLUMN IF NOT EXISTS blood_pressure_systolic INTEGER CHECK (blood_pressure_systolic > 0 AND blood_pressure_systolic < 300),
ADD COLUMN IF NOT EXISTS blood_pressure_diastolic INTEGER CHECK (blood_pressure_diastolic > 0 AND blood_pressure_diastolic < 200),
ADD COLUMN IF NOT EXISTS training_metadata JSONB DEFAULT '{}';

-- Update existing records to have default training_metadata if null
UPDATE public.synthetic_biomarker_training_data 
SET training_metadata = '{}' 
WHERE training_metadata IS NULL;
