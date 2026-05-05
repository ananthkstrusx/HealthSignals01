-- ============================================================================
-- CRITICAL SECURITY FIXES - Core Policy Consolidation
-- Addresses: PII exposure in profiles, user_roles policy cleanup
-- ============================================================================

-- ===========================================
-- FIX 1: Consolidate profiles table policies (13 → 4)
-- ===========================================

-- Drop all duplicate/overlapping SELECT policies on profiles
DROP POLICY IF EXISTS "Profiles are viewable by users" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_self" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_consolidated" ON public.profiles;

-- Drop duplicate INSERT policies
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_consolidated" ON public.profiles;

-- Drop duplicate UPDATE policies
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_self" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_consolidated" ON public.profiles;

-- Create consolidated, secure SELECT policy
CREATE POLICY "profiles_select_consolidated"
ON public.profiles FOR SELECT
TO authenticated
USING (
  auth.uid() = id 
  OR public.is_admin_or_super_user()
  OR (
    public.is_medical_professional() AND
    EXISTS (
      SELECT 1 FROM public.patient_consents pc
      WHERE pc.patient_id = profiles.id
      AND pc.granted_to_user_id = auth.uid()
      AND pc.status = 'active'
      AND (pc.valid_until IS NULL OR pc.valid_until > now())
    )
  )
);

CREATE POLICY "profiles_insert_consolidated"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_consolidated"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id OR public.is_admin_or_super_user())
WITH CHECK (auth.uid() = id OR public.is_admin_or_super_user());

-- ===========================================
-- FIX 2: Consolidate user_roles policies (9 → 4)
-- ===========================================

-- Drop all duplicate policies on user_roles
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_select_own" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_select_admin" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_select_consolidated" ON public.user_roles;

DROP POLICY IF EXISTS "Users can insert their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_insert_admin" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_insert_consolidated" ON public.user_roles;

DROP POLICY IF EXISTS "Users can update their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_update_admin" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_update_consolidated" ON public.user_roles;

DROP POLICY IF EXISTS "user_roles_delete_consolidated" ON public.user_roles;

-- Create consolidated policies
CREATE POLICY "user_roles_select_consolidated"
ON public.user_roles FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.is_admin_or_super_user());

CREATE POLICY "user_roles_insert_consolidated"
ON public.user_roles FOR INSERT
TO authenticated
WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY "user_roles_update_consolidated"
ON public.user_roles FOR UPDATE
TO authenticated
USING (public.is_admin_or_super_user())
WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY "user_roles_delete_consolidated"
ON public.user_roles FOR DELETE
TO authenticated
USING (public.is_admin_or_super_user());

-- ===========================================
-- FIX 3: Add PII Access Audit Logging
-- ===========================================

DROP TRIGGER IF EXISTS log_profile_pii_modification ON public.profiles;
DROP FUNCTION IF EXISTS public.log_pii_modification();

CREATE OR REPLACE FUNCTION public.log_pii_modification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Log when non-owner modifies a profile
  IF auth.uid() IS NOT NULL AND auth.uid() != COALESCE(NEW.id, OLD.id) THEN
    INSERT INTO public.security_audit_log (
      user_id,
      action,
      resource_type,
      resource_id,
      details
    ) VALUES (
      auth.uid(),
      'pii_profile_' || TG_OP,
      'profiles',
      COALESCE(NEW.id, OLD.id)::text,
      jsonb_build_object(
        'operation', TG_OP,
        'accessed_user', COALESCE(NEW.id, OLD.id),
        'is_medical_staff', public.is_medical_professional(),
        'is_admin', public.is_admin_or_super_user(),
        'timestamp', now()
      )
    );
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER log_profile_pii_modification
AFTER INSERT OR UPDATE OR DELETE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.log_pii_modification();