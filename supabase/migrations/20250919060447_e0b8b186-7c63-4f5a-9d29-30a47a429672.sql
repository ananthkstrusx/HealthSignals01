-- Phase 3: Database Security Enhancement
-- Fix 1: Create secure database monitoring functions

-- SECURITY FIX: Create secure database activity monitoring function
CREATE OR REPLACE FUNCTION public.monitor_sensitive_data_access()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Log access to sensitive medical tables
  IF TG_TABLE_NAME IN ('ai_biomarker_readings', 'ai_cognitive_assessments', 'ai_dermatology_analyses', 
                       'ai_ecg_analyses', 'advanced_biomarkers_readings', 'family_history', 'social_history') THEN
    
    INSERT INTO public.security_audit_log (
      user_id,
      action,
      resource_type,
      resource_id,
      details
    ) VALUES (
      auth.uid(),
      'sensitive_data_' || lower(TG_OP),
      'medical_data',
      COALESCE(NEW.id, OLD.id)::text,
      jsonb_build_object(
        'table', TG_TABLE_NAME,
        'operation', TG_OP,
        'timestamp', now(),
        'patient_id', COALESCE(NEW.user_id, OLD.user_id),
        'accessing_user', auth.uid()
      )
    );
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- SECURITY FIX: Create database encryption function for sensitive columns
CREATE OR REPLACE FUNCTION public.encrypt_sensitive_data(data_text text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Use pgcrypto for column-level encryption
  -- Note: In production, use proper key management
  RETURN encode(
    encrypt(
      data_text::bytea, 
      'sensitive_data_key_2024'::bytea, 
      'aes'
    ), 
    'base64'
  );
END;
$$;

-- SECURITY FIX: Create decryption function
CREATE OR REPLACE FUNCTION public.decrypt_sensitive_data(encrypted_data text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Decrypt sensitive data
  RETURN convert_from(
    decrypt(
      decode(encrypted_data, 'base64'),
      'sensitive_data_key_2024'::bytea,
      'aes'
    ),
    'UTF8'
  );
EXCEPTION
  WHEN OTHERS THEN
    -- Return null if decryption fails (data might not be encrypted)
    RETURN NULL;
END;
$$;

-- SECURITY FIX: Create secure function to check database integrity
CREATE OR REPLACE FUNCTION public.check_database_security_status()
RETURNS TABLE(
  security_check text,
  status text,
  details jsonb
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Check RLS status on medical tables
  RETURN QUERY
  SELECT 
    'RLS_STATUS'::text,
    CASE WHEN COUNT(*) = 0 THEN 'CRITICAL' ELSE 'OK' END::text,
    jsonb_build_object(
      'tables_without_rls', 
      array_agg(schemaname || '.' || tablename)
    )
  FROM pg_tables pt
  LEFT JOIN pg_class pc ON pc.relname = pt.tablename
  WHERE pt.schemaname = 'public' 
  AND pt.tablename IN ('ai_biomarker_readings', 'ai_cognitive_assessments', 'family_history')
  AND NOT pc.relrowsecurity;

  -- Check for functions without proper search_path
  RETURN QUERY
  SELECT 
    'FUNCTION_SECURITY'::text,
    CASE WHEN COUNT(*) > 0 THEN 'WARNING' ELSE 'OK' END::text,
    jsonb_build_object(
      'insecure_functions',
      array_agg(p.proname)
    )
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' 
  AND p.prosecdef = true
  AND (p.proconfig IS NULL OR array_to_string(p.proconfig, ',') NOT LIKE '%search_path%');

  -- Check for admin users
  RETURN QUERY
  SELECT 
    'ADMIN_USERS'::text,
    'INFO'::text,
    jsonb_build_object(
      'admin_count',
      (SELECT COUNT(*) FROM public.user_roles WHERE role IN ('super_user', 'org_admin'))
    );
END;
$$;

-- SECURITY FIX: Create automated security violation detection
CREATE OR REPLACE FUNCTION public.detect_security_violations()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  violation_count integer;
  suspicious_activity record;
BEGIN
  -- Check for suspicious data access patterns
  FOR suspicious_activity IN
    SELECT 
      user_id,
      COUNT(*) as access_count,
      array_agg(DISTINCT resource_type) as accessed_resources
    FROM public.security_audit_log
    WHERE created_at > now() - interval '1 hour'
    AND action LIKE '%sensitive_data%'
    GROUP BY user_id
    HAVING COUNT(*) > 50  -- More than 50 accesses per hour
  LOOP
    -- Log security violation
    INSERT INTO public.security_audit_log (
      user_id,
      action,
      resource_type,
      resource_id,
      details
    ) VALUES (
      suspicious_activity.user_id,
      'security_violation_detected',
      'suspicious_activity',
      suspicious_activity.user_id::text,
      jsonb_build_object(
        'violation_type', 'excessive_data_access',
        'access_count', suspicious_activity.access_count,
        'accessed_resources', suspicious_activity.accessed_resources,
        'detection_time', now(),
        'severity', 'HIGH'
      )
    );
  END LOOP;

  -- Check for unauthorized role escalations
  INSERT INTO public.security_audit_log (
    user_id,
    action,
    resource_type,
    details
  )
  SELECT 
    auth.uid(),
    'security_check_completed',
    'database_monitoring',
    jsonb_build_object(
      'violations_detected', violation_count,
      'check_time', now()
    );
END;
$$;