-- Tighten RLS on sensitive tables to prevent public reads
-- ai_genomics_population_analysis: restrict SELECT to record owners and admins
ALTER TABLE IF EXISTS public.ai_genomics_population_analysis ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view population analysis" ON public.ai_genomics_population_analysis;

CREATE POLICY IF NOT EXISTS "Users can view their own population analysis"
ON public.ai_genomics_population_analysis
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Admins can view all population analysis"
ON public.ai_genomics_population_analysis
FOR SELECT
TO authenticated
USING (public.is_admin_or_super_user());

-- notification_channel_usage: ensure only admins can view
ALTER TABLE IF EXISTS public.notification_channel_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Org admins and super_user can view channel usage" ON public.notification_channel_usage;

CREATE POLICY IF NOT EXISTS "Admins can view channel usage"
ON public.notification_channel_usage
FOR SELECT
TO authenticated
USING (public.is_admin_or_super_user());