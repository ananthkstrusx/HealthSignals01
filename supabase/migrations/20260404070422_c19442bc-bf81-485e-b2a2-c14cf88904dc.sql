-- Recreate security_dashboard view with security_invoker to enforce underlying RLS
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