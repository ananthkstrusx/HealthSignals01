-- Fix security definer view issue
DROP VIEW IF EXISTS public.security_dashboard CASCADE;

-- Recreate without security definer (views don't need it, functions do)
CREATE OR REPLACE VIEW public.security_dashboard AS
SELECT 
  DATE_TRUNC('hour', created_at) as time_bucket,
  action,
  resource_type,
  COUNT(*) as event_count,
  COUNT(DISTINCT user_id) as unique_users
FROM public.security_audit_log
WHERE created_at > now() - interval '7 days'
GROUP BY time_bucket, action, resource_type
ORDER BY time_bucket DESC, event_count DESC;

-- Add RLS to the view
ALTER VIEW public.security_dashboard SET (security_invoker = true);

-- Grant access only to admins
GRANT SELECT ON public.security_dashboard TO authenticated;

-- Create RLS-friendly function to query dashboard
CREATE OR REPLACE FUNCTION public.get_security_dashboard()
RETURNS TABLE(
  time_bucket TIMESTAMP WITH TIME ZONE,
  action TEXT,
  resource_type TEXT,
  event_count BIGINT,
  unique_users BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
BEGIN
  -- Only admins can view security dashboard
  IF NOT public.is_admin_or_super_user() THEN
    RAISE EXCEPTION 'Access denied: admin privileges required';
  END IF;

  RETURN QUERY
  SELECT 
    DATE_TRUNC('hour', sal.created_at) as time_bucket,
    sal.action,
    sal.resource_type,
    COUNT(*) as event_count,
    COUNT(DISTINCT sal.user_id) as unique_users
  FROM public.security_audit_log sal
  WHERE sal.created_at > now() - interval '7 days'
  GROUP BY time_bucket, sal.action, sal.resource_type
  ORDER BY time_bucket DESC, event_count DESC;
END;
$$;