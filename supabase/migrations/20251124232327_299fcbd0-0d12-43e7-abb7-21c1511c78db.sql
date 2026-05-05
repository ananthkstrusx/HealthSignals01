-- Enable RLS on user_organizations if not already enabled
ALTER TABLE public.user_organizations ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own organization memberships
CREATE POLICY "Users can view own organization memberships"
ON public.user_organizations
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Policy: Users can view other users in their organizations
CREATE POLICY "Users can view org members"
ON public.user_organizations
FOR SELECT
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id 
    FROM public.user_organizations 
    WHERE user_id = auth.uid()
  )
);

-- Policy: Allow seniors to view user_roles of people in their organization
CREATE POLICY "Seniors can view roles in their org"
ON public.user_roles
FOR SELECT
TO authenticated
USING (
  user_id IN (
    SELECT uo.user_id 
    FROM public.user_organizations uo
    WHERE uo.organization_id IN (
      SELECT organization_id 
      FROM public.user_organizations 
      WHERE user_id = auth.uid()
    )
  )
);

-- Policy: Allow seniors to view profiles of people in their organization
CREATE POLICY "Seniors can view profiles in their org"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT uo.user_id 
    FROM public.user_organizations uo
    WHERE uo.organization_id IN (
      SELECT organization_id 
      FROM public.user_organizations 
      WHERE user_id = auth.uid()
    )
  )
);