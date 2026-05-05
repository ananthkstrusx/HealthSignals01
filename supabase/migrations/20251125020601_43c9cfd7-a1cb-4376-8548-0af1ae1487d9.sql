-- Fix infinite recursion in user_organizations RLS policies
-- The issue: user_organizations policy calls get_user_organization_ids() which queries user_organizations

-- Drop all related policies first
DROP POLICY IF EXISTS "Users can view org members v3" ON public.user_organizations;
DROP POLICY IF EXISTS "Users can view org members v2" ON public.user_organizations;
DROP POLICY IF EXISTS "Users can view org members" ON public.user_organizations;
DROP POLICY IF EXISTS "Seniors can view roles in their org v3" ON public.user_roles;
DROP POLICY IF EXISTS "Seniors can view profiles in their org v3" ON public.profiles;

-- Drop the function
DROP FUNCTION IF EXISTS public.get_user_organization_ids(uuid);

-- Recreate the function with SECURITY DEFINER to bypass RLS completely
CREATE OR REPLACE FUNCTION public.get_user_organization_ids(p_user_id uuid)
RETURNS TABLE(organization_id uuid)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- This function bypasses RLS by using SECURITY DEFINER
  RETURN QUERY
  SELECT uo.organization_id 
  FROM public.user_organizations uo
  WHERE uo.user_id = p_user_id;
END;
$$;

-- Create simple policy for user_organizations - users can only see their own memberships
CREATE POLICY "Users can view their own org memberships"
ON public.user_organizations
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Now use the function for other tables (no recursion since they don't query user_organizations in their policies)
CREATE POLICY "Users can view roles in their organizations"
ON public.user_roles
FOR SELECT
TO authenticated
USING (
  user_id IN (
    SELECT uo.user_id 
    FROM public.user_organizations uo
    WHERE uo.organization_id IN (
      SELECT get_user_organization_ids(auth.uid())
    )
  )
);

CREATE POLICY "Users can view profiles in their organizations"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT uo.user_id 
    FROM public.user_organizations uo
    WHERE uo.organization_id IN (
      SELECT get_user_organization_ids(auth.uid())
    )
  )
  OR id = auth.uid()
);