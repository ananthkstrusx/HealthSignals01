-- Add time-aware context metadata to ai_biomarker_readings table
-- This enables Forecura's Time-Aware AI Biomarker Intelligence Layer

-- Add time_context_metadata column to store fasting/post-prandial classification
ALTER TABLE public.ai_biomarker_readings 
ADD COLUMN IF NOT EXISTS time_context_metadata JSONB DEFAULT NULL;

-- Add index for time context queries
CREATE INDEX IF NOT EXISTS idx_ai_biomarker_readings_time_context 
ON public.ai_biomarker_readings USING gin (time_context_metadata);

-- Add comment explaining the column
COMMENT ON COLUMN public.ai_biomarker_readings.time_context_metadata IS 
'Time-aware context metadata including fasting status, circadian phase, time of day classification, and context-specific thresholds applied to biomarkers';

-- Example structure of time_context_metadata:
-- {
--   "timestamp": "2025-11-09T09:15:00Z",
--   "timezone": "America/New_York",
--   "time_context": "Post-Prandial (Morning)",
--   "fasting_status": "Post-Prandial",
--   "time_phase": "Morning",
--   "hours_since_meal": 1.5,
--   "circadian_phase": "Morning Rise",
--   "expected_variance": 10
-- }