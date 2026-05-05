
-- Drop any existing policies on organizations table
DROP POLICY IF EXISTS "Admin access only" ON public.organizations;
DROP POLICY IF EXISTS "Admins can manage all organizations" ON public.organizations;
DROP POLICY IF EXISTS "Users can view organizations" ON public.organizations;
DROP POLICY IF EXISTS "Users can create organizations" ON public.organizations;

-- Create comprehensive RLS policies for organizations table

-- 1. Allow all authenticated users to view organizations
CREATE POLICY "Authenticated users can view organizations"
ON public.organizations
FOR SELECT
TO authenticated
USING (true);

-- 2. Allow authenticated users to create organizations (for onboarding/setup)
CREATE POLICY "Authenticated users can create organizations"
ON public.organizations
FOR INSERT
TO authenticated
WITH CHECK (true);

-- 3. Only admins can update organizations
CREATE POLICY "Admins can update organizations"
ON public.organizations
FOR UPDATE
TO authenticated
USING (public.is_admin_or_super_user())
WITH CHECK (public.is_admin_or_super_user());

-- 4. Only admins can delete organizations
CREATE POLICY "Admins can delete organizations"
ON public.organizations
FOR DELETE
TO authenticated
USING (public.is_admin_or_super_user());
