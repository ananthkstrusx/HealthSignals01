-- SECURITY FIX: Comprehensive fix for infinite recursion - Phase 1
-- Handle dependencies properly by dropping policies first

-- 1. Drop all existing policies on profiles that may reference problematic functions
DROP POLICY IF EXISTS "Secure profile view access" ON public.profiles;
DROP POLICY IF EXISTS "Secure profile updates" ON public.profiles;
DROP POLICY IF EXISTS "Anyone can view profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Super users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Super users can modify all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to view their own profiles and medical staff to view patient profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to update their own profile and medical staff to update patient profiles" ON public.profiles;

-- 2. Now safely drop the problematic functions with CASCADE
DROP FUNCTION IF EXISTS public.is_medical_staff_with_patient_access(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.is_admin_user(uuid) CASCADE;

-- 3. Create a single, standardized admin check function to prevent recursion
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

-- 4. Create minimal, non-recursive policies for profiles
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

-- 5. Log the first phase completion
INSERT INTO public.security_audit_log (
  user_id, action, resource_type, resource_id, details
) VALUES (
  auth.uid(),
  'security_fix_phase_1',
  'database_policies', 
  'profiles_table',
  jsonb_build_object(
    'policies_dropped', true,
    'problematic_functions_removed', true,
    'new_policies_created', true,
    'timestamp', now()
  )
);