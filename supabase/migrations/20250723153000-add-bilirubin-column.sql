
-- Add missing bilirubin column to synthetic_biomarker_training_data table
ALTER TABLE public.synthetic_biomarker_training_data 
ADD COLUMN IF NOT EXISTS bilirubin NUMERIC CHECK (bilirubin >= 0 AND bilirubin <= 10);

-- Update existing records to have a default bilirubin value if null
UPDATE public.synthetic_biomarker_training_data 
SET bilirubin = 0.5 + (random() * 0.8) -- Random value between 0.5-1.3 mg/dL (normal range)
WHERE bilirubin IS NULL;
