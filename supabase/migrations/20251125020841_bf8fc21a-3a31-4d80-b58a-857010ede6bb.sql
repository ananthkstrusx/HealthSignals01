-- Complete fix for infinite recursion - use a bypass approach for super_users
-- Drop all existing policies that could cause recursion
DROP POLICY IF EXISTS "Users can view their own org memberships" ON public.user_organizations;
DROP POLICY IF EXISTS "Users can view roles in their organizations" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view profiles in their organizations" ON public.profiles;

-- Create a helper function to check if user is super_user (bypasses all RLS)
CREATE OR REPLACE FUNCTION public.is_super_user_secure(p_user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = p_user_id AND role = 'super_user'
  );
END;
$$;

-- Simple policy for user_organizations: own data OR super_user
CREATE POLICY "Users can view own org memberships or super_user"
ON public.user_organizations
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid() 
  OR public.is_super_user_secure()
);

-- Simple policy for user_roles: own role OR super_user can see all
CREATE POLICY "Users can view own roles or super_user sees all"
ON public.user_roles
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid() 
  OR public.is_super_user_secure()
);

-- Simple policy for profiles: own profile OR super_user can see all
CREATE POLICY "Users can view own profile or super_user sees all"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid() 
  OR public.is_super_user_secure()
);