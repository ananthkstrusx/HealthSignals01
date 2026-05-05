-- Phase 3 Part 2: Add monitoring triggers and create security monitoring Edge Function

-- SECURITY FIX: Add monitoring triggers to sensitive medical tables
CREATE TRIGGER monitor_biomarker_access
  AFTER INSERT OR UPDATE OR DELETE ON public.ai_biomarker_readings
  FOR EACH ROW EXECUTE FUNCTION public.monitor_sensitive_data_access();

CREATE TRIGGER monitor_cognitive_access
  AFTER INSERT OR UPDATE OR DELETE ON public.ai_cognitive_assessments
  FOR EACH ROW EXECUTE FUNCTION public.monitor_sensitive_data_access();

CREATE TRIGGER monitor_dermatology_access
  AFTER INSERT OR UPDATE OR DELETE ON public.ai_dermatology_analyses
  FOR EACH ROW EXECUTE FUNCTION public.monitor_sensitive_data_access();

CREATE TRIGGER monitor_ecg_access
  AFTER INSERT OR UPDATE OR DELETE ON public.ai_ecg_analyses
  FOR EACH ROW EXECUTE FUNCTION public.monitor_sensitive_data_access();

-- SECURITY FIX: Create scheduled job for security monitoring
CREATE OR REPLACE FUNCTION public.run_security_monitoring()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Run automated security violation detection
  PERFORM public.detect_security_violations();
  
  -- Log monitoring run
  INSERT INTO public.security_audit_log (
    user_id,
    action,
    resource_type,
    details
  ) VALUES (
    null, -- System action
    'automated_security_monitoring',
    'system',
    jsonb_build_object(
      'monitoring_time', now(),
      'status', 'completed'
    )
  );
END;
$$;

-- SECURITY FIX: Create function to generate security report
CREATE OR REPLACE FUNCTION public.generate_security_report(
  start_date timestamp with time zone DEFAULT now() - interval '24 hours',
  end_date timestamp with time zone DEFAULT now()
)
RETURNS TABLE(
  report_section text,
  summary jsonb
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Data access summary
  RETURN QUERY
  SELECT 
    'DATA_ACCESS_SUMMARY'::text,
    jsonb_build_object(
      'total_accesses', COUNT(*),
      'unique_users', COUNT(DISTINCT user_id),
      'sensitive_data_accesses', COUNT(*) FILTER (WHERE action LIKE '%sensitive_data%'),
      'period_start', start_date,
      'period_end', end_date
    )
  FROM public.security_audit_log
  WHERE created_at BETWEEN start_date AND end_date;

  -- Security violations
  RETURN QUERY
  SELECT 
    'SECURITY_VIOLATIONS'::text,
    jsonb_build_object(
      'total_violations', COUNT(*),
      'high_severity', COUNT(*) FILTER (WHERE details->>'severity' = 'HIGH'),
      'violation_types', array_agg(DISTINCT details->>'violation_type')
    )
  FROM public.security_audit_log
  WHERE created_at BETWEEN start_date AND end_date
  AND action = 'security_violation_detected';

  -- Top accessing users
  RETURN QUERY
  SELECT 
    'TOP_USERS'::text,
    jsonb_build_object(
      'top_users', array_agg(
        jsonb_build_object(
          'user_id', user_id,
          'access_count', access_count
        )
      )
    )
  FROM (
    SELECT 
      user_id,
      COUNT(*) as access_count
    FROM public.security_audit_log
    WHERE created_at BETWEEN start_date AND end_date
    AND user_id IS NOT NULL
    GROUP BY user_id
    ORDER BY COUNT(*) DESC
    LIMIT 10
  ) top_users;
END;
$$;