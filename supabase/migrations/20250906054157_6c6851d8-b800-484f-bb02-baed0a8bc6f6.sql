-- CRITICAL SECURITY FIXES

-- 1. Fix all SECURITY DEFINER functions to have proper search_path
-- This prevents privilege escalation attacks

-- Fix get_user_role function
ALTER FUNCTION public.get_user_role(uuid) SET search_path = public, auth;

-- Fix get_user_role_secure function
ALTER FUNCTION public.get_user_role_secure(uuid) SET search_path = public, auth;

-- Fix get_user_roles_secure function
ALTER FUNCTION public.get_user_roles_secure(uuid) SET search_path = public, auth;

-- Fix email_exists_secure function
ALTER FUNCTION public.email_exists_secure(text) SET search_path = public, auth;

-- Fix is_admin_secure function
ALTER FUNCTION public.is_admin_secure() SET search_path = public, auth;

-- Fix is_admin_or_super_user function
ALTER FUNCTION public.is_admin_or_super_user() SET search_path = public, auth;

-- Fix validate_medical_access function
ALTER FUNCTION public.validate_medical_access(uuid, uuid) SET search_path = public, auth;

-- Fix has_role function
ALTER FUNCTION public.has_role(uuid, user_role) SET search_path = public, auth;

-- Fix is_medical_staff function
ALTER FUNCTION public.is_medical_staff() SET search_path = public, auth;

-- Fix is_allowed_population_industry function
ALTER FUNCTION public.is_allowed_population_industry(uuid) SET search_path = public, auth;

-- Fix user_in_org_or_admin function
ALTER FUNCTION public.user_in_org_or_admin(uuid) SET search_path = public, auth;

-- Fix can_access_population_health function
ALTER FUNCTION public.can_access_population_health(uuid) SET search_path = public, auth;

-- Fix get_public_pricing function
ALTER FUNCTION public.get_public_pricing(text, text) SET search_path = public, auth;

-- Fix insert_encounter function
ALTER FUNCTION public.insert_encounter(uuid, text, text, timestamp with time zone, text, text, text, text) SET search_path = public, auth;

-- Fix insert_clinical_note function
ALTER FUNCTION public.insert_clinical_note(uuid, text, text, timestamp with time zone, text, text, text) SET search_path = public, auth;

-- Fix get_user_encounters function
ALTER FUNCTION public.get_user_encounters(uuid) SET search_path = public, auth;

-- Fix get_user_clinical_notes function
ALTER FUNCTION public.get_user_clinical_notes(uuid) SET search_path = public, auth;

-- Fix log_data_access function
ALTER FUNCTION public.log_data_access(uuid, uuid, text, jsonb) SET search_path = public, auth;

-- Fix initialize_patient_consents_for_team_member function
ALTER FUNCTION public.initialize_patient_consents_for_team_member(uuid, uuid) SET search_path = public, auth;

-- Fix create_comprehensive_trial_user function
ALTER FUNCTION public.create_comprehensive_trial_user(uuid, integer, boolean, integer, text) SET search_path = public, auth;

-- Fix update_trial_user_tab_permissions function
ALTER FUNCTION public.update_trial_user_tab_permissions(uuid, jsonb) SET search_path = public, auth;

-- Fix get_user_ai_permissions function
ALTER FUNCTION public.get_user_ai_permissions(uuid) SET search_path = public, auth;

-- Fix get_user_page_permissions function
ALTER FUNCTION public.get_user_page_permissions(uuid) SET search_path = public, auth;

-- Fix get_user_tab_permissions function
ALTER FUNCTION public.get_user_tab_permissions(uuid) SET search_path = public, auth;

-- Fix get_or_create_regional_settings function
ALTER FUNCTION public.get_or_create_regional_settings(uuid) SET search_path = public, auth;

-- Fix handle_new_user function
ALTER FUNCTION public.handle_new_user() SET search_path = public, auth;

-- Fix update_modified_column function
ALTER FUNCTION public.update_modified_column() SET search_path = public, auth;

-- Fix log_security_event function
ALTER FUNCTION public.log_security_event(text, text, text, jsonb) SET search_path = public, auth;

-- 2. REVOKE PUBLIC EXECUTE permissions and grant only to authenticated users
REVOKE EXECUTE ON FUNCTION public.get_user_role(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_user_role(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.get_user_role_secure(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_user_role_secure(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.get_user_roles_secure(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_user_roles_secure(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, user_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, user_role) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.is_admin_secure() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin_secure() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.is_admin_or_super_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin_or_super_user() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.is_medical_staff() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_medical_staff() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.validate_medical_access(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_medical_access(uuid, uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.insert_encounter(uuid, text, text, timestamp with time zone, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.insert_encounter(uuid, text, text, timestamp with time zone, text, text, text, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.insert_clinical_note(uuid, text, text, timestamp with time zone, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.insert_clinical_note(uuid, text, text, timestamp with time zone, text, text, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.get_user_encounters(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_user_encounters(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.get_user_clinical_notes(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_user_clinical_notes(uuid) TO authenticated;

-- 3. Enable RLS on critical tables that may be missing it
-- Check if synergetics table exists and enable RLS
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'synergetics') THEN
    ALTER TABLE public.synergetics ENABLE ROW LEVEL SECURITY;
    
    -- Drop any overly permissive policies
    DROP POLICY IF EXISTS "Enable read access for all users" ON public.synergetics;
    DROP POLICY IF EXISTS "Public read access" ON public.synergetics;
    
    -- Add secure policies
    CREATE POLICY "Users can view their own synergetics data" ON public.synergetics
      FOR SELECT USING (auth.uid() = user_id);
      
    CREATE POLICY "Admins can view all synergetics data" ON public.synergetics
      FOR SELECT USING (public.is_admin_or_super_user());
      
    CREATE POLICY "Users can insert their own synergetics data" ON public.synergetics
      FOR INSERT WITH CHECK (auth.uid() = user_id);
      
    CREATE POLICY "Admins can manage all synergetics data" ON public.synergetics
      FOR ALL USING (public.is_admin_or_super_user());
  END IF;
END $$;