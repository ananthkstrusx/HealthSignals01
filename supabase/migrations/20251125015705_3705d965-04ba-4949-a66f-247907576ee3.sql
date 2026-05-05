-- Drop the problematic recursive policies
DROP POLICY IF EXISTS "Users can view org members" ON public.user_organizations;
DROP POLICY IF EXISTS "Seniors can view roles in their org" ON public.user_roles;
DROP POLICY IF EXISTS "Seniors can view profiles in their org" ON public.profiles;

-- Fix: Create non-recursive policy for user_organizations using a security definer function
CREATE OR REPLACE FUNCTION public.get_user_organization_ids(p_user_id uuid)
RETURNS TABLE(organization_id uuid)
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT organization_id 
  FROM public.user_organizations 
  WHERE user_id = p_user_id;
$$;

-- Recreate user_organizations policy without recursion
CREATE POLICY "Users can view org members v2"
ON public.user_organizations
FOR SELECT
TO authenticated
USING (
  organization_id IN (
    SELECT get_user_organization_ids(auth.uid())
  )
);

-- Recreate user_roles policy without recursion
CREATE POLICY "Seniors can view roles in their org v2"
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

-- Recreate profiles policy without recursion
CREATE POLICY "Seniors can view profiles in their org v2"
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
);