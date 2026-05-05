-- Add consent_for_training column to acuvital_scans table
-- This enables real data integration for hybrid ML training

ALTER TABLE public.acuvital_scans
ADD COLUMN IF NOT EXISTS consent_for_training boolean DEFAULT false;

-- Add index for efficient querying of training-eligible scans
CREATE INDEX IF NOT EXISTS idx_acuvital_scans_training_consent 
ON public.acuvital_scans (consent_for_training, signal_quality_score)
WHERE consent_for_training = true;

-- Add comment for documentation
COMMENT ON COLUMN public.acuvital_scans.consent_for_training IS 
'Indicates user has explicitly consented to use this scan for ML training. Only high-SQI consented scans are used (max 30% of training data).';

-- RLS policy: Users can update their own consent flag
CREATE POLICY "Users can update their own training consent"
ON public.acuvital_scans
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);