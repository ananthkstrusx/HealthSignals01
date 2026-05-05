
-- Check if ai_analysis column exists and add it if missing
DO $$ 
BEGIN
    -- Check if the column exists
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'symptom_assessments_prescreening' 
        AND column_name = 'ai_analysis'
    ) THEN
        -- Add the missing ai_analysis column
        ALTER TABLE public.symptom_assessments_prescreening 
        ADD COLUMN ai_analysis jsonb DEFAULT '{}'::jsonb;
    END IF;
    
    -- Also check and add confidence_score if missing
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'symptom_assessments_prescreening' 
        AND column_name = 'confidence_score'
    ) THEN
        ALTER TABLE public.symptom_assessments_prescreening 
        ADD COLUMN confidence_score integer;
    END IF;
END $$;
