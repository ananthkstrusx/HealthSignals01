-- SECURITY FIX: Database security hardening (corrected)
-- Fix function search_path issues and enhance RLS policies

-- Fix search_path for security-critical functions
ALTER FUNCTION public.get_current_user_role() SET search_path = 'public', 'auth';
ALTER FUNCTION public.has_role(uuid, user_role) SET search_path = 'public', 'auth';
ALTER FUNCTION public.is_super_user() SET search_path = 'public', 'auth';
ALTER FUNCTION public.is_admin_user() SET search_path = 'public', 'auth';

-- Create enhanced security audit function
CREATE OR REPLACE FUNCTION public.log_sensitive_data_access_enhanced()
RETURNS TRIGGER AS $$
BEGIN
  -- Enhanced logging for all sensitive medical data access
  INSERT INTO public.security_audit_log (
    user_id,
    action,
    resource_type,
    resource_id,
    details
  ) VALUES (
    auth.uid(),
    'sensitive_medical_data_access',
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id)::text,
    jsonb_build_object(
      'table', TG_TABLE_NAME,
      'operation', TG_OP,
      'patient_id', COALESCE(NEW.user_id, OLD.user_id),
      'timestamp', now(),
      'is_self_access', auth.uid() = COALESCE(NEW.user_id, OLD.user_id),
      'security_level', 'CRITICAL'
    )
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public', 'auth';

-- Enhanced medical data access validation
CREATE OR REPLACE FUNCTION public.validate_medical_data_access(target_user_id uuid)
RETURNS boolean AS $$
BEGIN
  -- Only allow access if user is the patient, has valid consent, or is admin
  RETURN (
    auth.uid() = target_user_id OR
    public.is_admin_user() OR
    EXISTS (
      SELECT 1 FROM public.patient_consents
      WHERE patient_id = target_user_id
      AND granted_to_user_id = auth.uid()
      AND status = 'active'
      AND (valid_until IS NULL OR valid_until > now())
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public', 'auth';

-- Enhanced rate limiting function with proper search_path
CREATE OR REPLACE FUNCTION public.check_rate_limit_enhanced(
  p_key text, 
  p_limit integer DEFAULT 100, 
  p_window_seconds integer DEFAULT 60,
  p_action text DEFAULT 'api_call'
)
RETURNS boolean AS $$
DECLARE
  current_count INTEGER;
  reset_time TIMESTAMP WITH TIME ZONE;
BEGIN
  reset_time := now() + (p_window_seconds || ' seconds')::interval;
  
  -- Try to insert or update with enhanced tracking
  INSERT INTO public.rate_limits (key, count, reset_time)
  VALUES (p_key, 1, reset_time)
  ON CONFLICT (key) DO UPDATE SET
    count = CASE 
      WHEN rate_limits.reset_time < now() THEN 1
      ELSE rate_limits.count + 1
    END,
    reset_time = CASE
      WHEN rate_limits.reset_time < now() THEN reset_time
      ELSE rate_limits.reset_time
    END,
    updated_at = now()
  RETURNING count INTO current_count;
  
  -- Log rate limiting events for security monitoring
  IF current_count > p_limit THEN
    INSERT INTO public.security_audit_log (
      user_id, action, resource_type, resource_id, details
    ) VALUES (
      auth.uid(),
      'rate_limit_exceeded',
      'rate_limiting',
      p_key,
      jsonb_build_object(
        'limit', p_limit,
        'current_count', current_count,
        'action_type', p_action,
        'window_seconds', p_window_seconds,
        'timestamp', now()
      )
    );
  END IF;
  
  -- Return true if rate limited (over limit)
  RETURN current_count > p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public', 'auth';