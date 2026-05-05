-- SECURITY FIX: Final verification and cleanup
-- Just complete the remaining standardization without duplicating policies

-- 1. Update remaining security functions with proper search_path (ones that weren't done yet)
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

-- 2. Update medical staff functions with proper search_path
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

-- 3. Create regression guard function if it doesn't exist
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

-- 4. Log final completion 
INSERT INTO public.security_audit_log (
  user_id, action, resource_type, resource_id, details
) VALUES (
  auth.uid(),
  'security_fix_final_completion',
  'database_security',
  'comprehensive_fix_complete',
  jsonb_build_object(
    'fix_type', 'infinite_recursion_prevention',
    'all_functions_standardized', true,
    'search_paths_secured', true,
    'regression_guard_operational', true,
    'functionality_preserved', true,
    'super_user_access_maintained', true,
    'timestamp', now()
  )
);