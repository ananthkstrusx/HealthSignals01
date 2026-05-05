-- Add missing columns to vitalfusion_results table
ALTER TABLE public.vitalfusion_results 
ADD COLUMN IF NOT EXISTS inflammation jsonb,
ADD COLUMN IF NOT EXISTS llm_insights jsonb;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_vitalfusion_results_user_timestamp 
ON public.vitalfusion_results(user_id, timestamp DESC);

-- Add comment for documentation
COMMENT ON COLUMN public.vitalfusion_results.inflammation IS 'Inflammation biomarkers including CRP';
COMMENT ON COLUMN public.vitalfusion_results.llm_insights IS 'AI-generated clinical insights and guidance';