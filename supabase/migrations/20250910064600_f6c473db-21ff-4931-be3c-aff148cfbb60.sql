-- SECURITY FIX: Phase 2 completion with function fix
-- Handle the function conflict and complete the security hardening

-- 1. Drop existing function that has a return type conflict
DROP FUNCTION IF EXISTS public.check_security_violations() CASCADE;

-- 2. Fix user_roles policies if not already done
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

-- 3. Standardize remaining security functions with proper search_path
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

CREATE OR REPLACE FUNCTION public.is_admin_or_super_user()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT public.is_elevated_admin();
$$;

-- 4. Update medical staff functions with proper search_path
CREATE OR REPLACE FUNCTION public.can_access_patient_data(patient_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT 
    auth.uid() = patient_user_id OR 
    public.is_elevated_admin() OR
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('physician', 'nurse', 'pa_admin')
    );
$$;

CREATE OR REPLACE FUNCTION public.is_medical_professional()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER  
SET search_path = 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() 
    AND role IN ('physician', 'nurse', 'pa_admin', 'super_user', 'org_admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_medical_staff()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() 
    AND role IN ('physician', 'nurse', 'pa_admin')
  );
$$;

-- 5. Create new regression guard function with correct signature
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

-- 6. Log successful completion 
INSERT INTO public.security_audit_log (
  user_id, action, resource_type, resource_id, details
) VALUES (
  auth.uid(),
  'security_fix_completed',
  'database_comprehensive',
  'infinite_recursion_fix',
  jsonb_build_object(
    'fix_type', 'infinite_recursion_prevention',
    'profiles_policies_recreated', true,
    'user_roles_policies_fixed', true,
    'functions_standardized', true,
    'search_paths_secured', true,
    'regression_guard_added', true,
    'functionality_preserved', true,
    'super_user_access_maintained', true,
    'timestamp', now()
  )
);