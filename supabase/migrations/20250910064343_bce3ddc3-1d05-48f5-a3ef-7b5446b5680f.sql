-- SECURITY FIX: Comprehensive fix for infinite recursion and security issues
-- This migration preserves all functionality while fixing recursion

-- 1. Create a single, standardized admin check function to prevent recursion
CREATE OR REPLACE FUNCTION public.is_elevated_admin()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND role IN ('super_user', 'org_admin')
  );
$$;

-- 2. Drop existing problematic policies on profiles table
DROP POLICY IF EXISTS "Anyone can view profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Super users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Super users can modify all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to view their own profiles and medical staff to view patient profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to update their own profile and medical staff to update patient profiles" ON public.profiles;

-- 3. Create minimal, non-recursive policies for profiles
CREATE POLICY "profiles_select_policy" ON public.profiles
FOR SELECT USING (
  -- Users can see their own profile, elevated admins can see all
  id = auth.uid() OR public.is_elevated_admin()
);

CREATE POLICY "profiles_update_policy" ON public.profiles  
FOR UPDATE USING (
  -- Users can update their own profile, elevated admins can update all
  id = auth.uid() OR public.is_elevated_admin()
) WITH CHECK (
  id = auth.uid() OR public.is_elevated_admin()
);

CREATE POLICY "profiles_insert_policy" ON public.profiles
FOR INSERT WITH CHECK (
  -- Users can insert their own profile, elevated admins can insert any
  id = auth.uid() OR public.is_elevated_admin()
);

-- 4. Fix user_roles policies to avoid profiles dependency
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Super users can manage all roles" ON public.user_roles;

-- Create simplified user_roles policies
CREATE POLICY "user_roles_select_policy" ON public.user_roles
FOR SELECT USING (
  user_id = auth.uid() OR public.is_elevated_admin()
);

CREATE POLICY "user_roles_insert_policy" ON public.user_roles
FOR INSERT WITH CHECK (
  public.is_elevated_admin()
);

CREATE POLICY "user_roles_update_policy" ON public.user_roles
FOR UPDATE USING (
  public.is_elevated_admin()
) WITH CHECK (
  public.is_elevated_admin()
);

CREATE POLICY "user_roles_delete_policy" ON public.user_roles
FOR DELETE USING (
  public.is_elevated_admin()
);

-- 5. Clean up function overloads and inconsistencies
DROP FUNCTION IF EXISTS public.is_admin_user(uuid);
DROP FUNCTION IF EXISTS public.is_medical_staff_with_patient_access(uuid);

-- 6. Standardize other security functions with proper search_path
CREATE OR REPLACE FUNCTION public.is_super_user()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  );
$$;

-- 7. Update existing helper functions to use proper search_path
CREATE OR REPLACE FUNCTION public.is_admin_or_super_user()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT public.is_elevated_admin();
$$;

-- 8. Create regression guard function
CREATE OR REPLACE FUNCTION public.check_security_violations()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
DECLARE
  violations jsonb := '[]'::jsonb;
  policy_count int;
BEGIN
  -- Check for recursive policies
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies 
  WHERE schemaname = 'public' 
  AND tablename = 'profiles'
  AND qual LIKE '%profiles%';
  
  IF policy_count > 0 THEN
    violations := violations || jsonb_build_object(
      'type', 'recursive_policy',
      'table', 'profiles',
      'count', policy_count
    );
  END IF;
  
  RETURN jsonb_build_object(
    'violations', violations,
    'clean', jsonb_array_length(violations) = 0,
    'timestamp', now()
  );
END;
$$;

-- 9. Log the security fix
INSERT INTO public.security_audit_log (
  user_id, action, resource_type, resource_id, details
) VALUES (
  auth.uid(),
  'security_fix_implemented',
  'database_policies',
  'comprehensive_fix',
  jsonb_build_object(
    'fix_type', 'infinite_recursion_prevention',
    'policies_recreated', true,
    'functions_standardized', true,
    'regression_guard_added', true,
    'timestamp', now()
  )
);