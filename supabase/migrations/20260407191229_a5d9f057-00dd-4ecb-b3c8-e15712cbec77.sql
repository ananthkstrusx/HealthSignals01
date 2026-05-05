
-- Fix 1: Remove pa_admin from is_elevated_admin() to prevent privilege escalation
CREATE OR REPLACE FUNCTION public.is_elevated_admin()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role::text IN ('super_user', 'org_admin')
  )
$$;

-- Fix 2: Recreate security_dashboard view with security_invoker to inherit RLS
DROP VIEW IF EXISTS public.security_dashboard;
CREATE VIEW public.security_dashboard
WITH (security_invoker = on)
AS
  SELECT
    date_trunc('hour', created_at) AS time_bucket,
    action,
    resource_type,
    COUNT(DISTINCT user_id) AS unique_users,
    COUNT(*) AS event_count
  FROM public.security_audit_enhanced
  GROUP BY 1, 2, 3;
