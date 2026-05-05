-- Add resolved_at and resolved_by columns to senior_health_updates table
ALTER TABLE public.senior_health_updates 
ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS resolved_by UUID REFERENCES auth.users(id);

-- Add index for better query performance on resolved alerts
CREATE INDEX IF NOT EXISTS idx_senior_health_updates_resolved 
ON public.senior_health_updates(resolved_at, senior_id);

-- Add index for filtering by severity and resolved status
CREATE INDEX IF NOT EXISTS idx_senior_health_updates_severity_resolved 
ON public.senior_health_updates(severity, resolved_at, senior_id);
