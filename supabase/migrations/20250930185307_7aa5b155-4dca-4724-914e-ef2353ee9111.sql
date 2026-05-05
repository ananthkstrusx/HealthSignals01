-- SECURITY FIX Phase 2: Add search_path to remaining database functions

-- Fix the one remaining function without search_path
CREATE OR REPLACE FUNCTION public.get_ai_service_permissions()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ai_modules jsonb;
  ai_tabs jsonb;
BEGIN
  -- Define all AI service modules
  ai_modules := jsonb_build_array(
    'agentic-ai',
    'ai-biomarkers', 
    'ai-disease-progression',
    'ai-wellbeing-score',
    'ai-document-intelligence',
    'ai-imaging',
    'ai-ecg',
    'ai-cognitive',
    'ai-dermatology',
    'ai-symptoms',
    'ai-lifestyle',
    'ai-nudging-rewards',
    'ai-neuro-psychiatry',
    'diet-nutrition'
  );
  
  -- Define all AI service tabs/sub-features
  ai_tabs := jsonb_build_array(
    'forecura_scan',
    'visualization',
    'analysis',
    'history',
    'settings',
    'overview',
    'real-time',
    'reports',
    'recommendations'
  );
  
  RETURN jsonb_build_object(
    'modules', ai_modules,
    'tabs', ai_tabs
  );
END;
$$;

-- Add audit trigger to profiles table for PII modification tracking
CREATE OR REPLACE FUNCTION public.audit_profile_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Log all profile modifications for audit trail
  INSERT INTO public.security_audit_log (
    user_id,
    action,
    resource_type,
    resource_id,
    details
  ) VALUES (
    auth.uid(),
    TG_OP || '_profile',
    'profile_pii',
    COALESCE(NEW.id, OLD.id)::text,
    jsonb_build_object(
      'modified_fields', CASE 
        WHEN TG_OP = 'UPDATE' THEN jsonb_build_object(
          'contact_email_changed', (OLD.contact_email IS DISTINCT FROM NEW.contact_email),
          'address_changed', (OLD.address IS DISTINCT FROM NEW.address),
          'insurance_changed', (OLD.insurance_info IS DISTINCT FROM NEW.insurance_info)
        )
        ELSE '{}'::jsonb
      END,
      'timestamp', now(),
      'ip_address', current_setting('request.headers', true)::json->>'x-forwarded-for'
    )
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Create trigger for profile audit logging
DROP TRIGGER IF EXISTS audit_profile_modifications ON public.profiles;
CREATE TRIGGER audit_profile_modifications
  AFTER INSERT OR UPDATE OR DELETE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_profile_changes();

-- Enhanced security monitoring function
CREATE OR REPLACE FUNCTION public.detect_suspicious_access_patterns()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  suspicious_count INTEGER;
BEGIN
  -- Detect rapid profile access from same user
  SELECT COUNT(*) INTO suspicious_count
  FROM public.security_audit_log
  WHERE user_id = auth.uid()
  AND action LIKE '%profile%'
  AND created_at > now() - interval '5 minutes'
  GROUP BY user_id
  HAVING COUNT(*) > 20;
  
  IF suspicious_count > 0 THEN
    PERFORM public.log_security_event_enhanced(
      'suspicious_profile_access_pattern',
      'high',
      'detect_suspicious_access_patterns',
      jsonb_build_object(
        'access_count', suspicious_count,
        'time_window', '5 minutes',
        'user_id', auth.uid()
      )
    );
  END IF;
END;
$$;