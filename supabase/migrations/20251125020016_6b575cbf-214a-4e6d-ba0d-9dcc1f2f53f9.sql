-- Drop policies that depend on the function
DROP POLICY IF EXISTS "Users can view org members v2" ON public.user_organizations;
DROP POLICY IF EXISTS "Seniors can view roles in their org v2" ON public.user_roles;
DROP POLICY IF EXISTS "Seniors can view profiles in their org v2" ON public.profiles;

-- Drop and recreate the function with proper search_path
DROP FUNCTION IF EXISTS public.get_user_organization_ids(uuid);

CREATE OR REPLACE FUNCTION public.get_user_organization_ids(p_user_id uuid)
RETURNS TABLE(organization_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT organization_id 
  FROM public.user_organizations 
  WHERE user_id = p_user_id;
$$;

-- Recreate policies using the fixed function
CREATE POLICY "Users can view org members v3"
ON public.user_organizations
FOR SELECT
TO authenticated
USING (
  organization_id IN (
    SELECT get_user_organization_ids(auth.uid())
  )
);

CREATE POLICY "Seniors can view roles in their org v3"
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

CREATE POLICY "Seniors can view profiles in their org v3"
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