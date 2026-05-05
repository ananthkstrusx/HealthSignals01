-- Add unique constraint on user_id and metric_type for upsert operations
ALTER TABLE public.acuvital_calibrations 
ADD CONSTRAINT acuvital_calibrations_user_metric_unique UNIQUE (user_id, metric_type);

-- Drop the redundant regular index since the unique constraint creates an implicit index
DROP INDEX IF EXISTS idx_acuvital_calibrations_user_metric;