-- Fix remaining security warnings by updating functions without proper search_path
-- Update all SECURITY DEFINER functions to have proper search_path settings

-- Fix functions that are missing search_path
DO $$
DECLARE
  func_record RECORD;
BEGIN
  -- Get all SECURITY DEFINER functions in public schema without proper search_path
  FOR func_record IN 
    SELECT p.proname, p.oid, pg_get_function_identity_arguments(p.oid) as args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prosecdef = true
      AND (p.proconfig IS NULL OR array_to_string(p.proconfig, ',') NOT LIKE '%search_path%')
  LOOP
    -- Add search_path to each function's configuration
    EXECUTE format('ALTER FUNCTION public.%I(%s) SET search_path = ''public'', ''auth''', 
                   func_record.proname, func_record.args);
  END LOOP;
END $$;

-- Specifically ensure critical functions have proper settings
ALTER FUNCTION public.is_admin_or_super_user() SET search_path = 'public', 'auth';
ALTER FUNCTION public.is_medical_staff() SET search_path = 'public', 'auth';
ALTER FUNCTION public.can_access_patient_data(uuid) SET search_path = 'public', 'auth';
ALTER FUNCTION public.is_medical_professional() SET search_path = 'public', 'auth';

-- Add security audit logging for critical operations
CREATE OR REPLACE FUNCTION public.log_critical_security_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
BEGIN
  -- Log role changes
  IF TG_TABLE_NAME = 'user_roles' THEN
    INSERT INTO public.security_audit_log (
      user_id, action, resource_type, resource_id, details
    ) VALUES (
      auth.uid(),
      TG_OP,
      'user_role_change',
      COALESCE(NEW.user_id, OLD.user_id)::text,
      jsonb_build_object(
        'role', COALESCE(NEW.role, OLD.role),
        'target_user', COALESCE(NEW.user_id, OLD.user_id),
        'timestamp', now()
      )
    );
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS audit_user_roles_changes ON public.user_roles;
CREATE TRIGGER audit_user_roles_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.log_critical_security_event();