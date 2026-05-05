-- Add RLS policies for acuvital_twinsphere_org_config
-- This table stores TwinSphere configuration per organization

-- Allow authenticated users to read their organization's config
CREATE POLICY "Users can view their organization config"
ON public.acuvital_twinsphere_org_config
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
    AND p.organization_id = acuvital_twinsphere_org_config.organization_id
  )
);

-- Allow org_admin/super_user to insert organization config
CREATE POLICY "Admins can insert organization config"
ON public.acuvital_twinsphere_org_config
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('org_admin'::user_role, 'super_user'::user_role)
  )
);

-- Allow org_admin/super_user to update their organization's config
CREATE POLICY "Admins can update organization config"
ON public.acuvital_twinsphere_org_config
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('org_admin'::user_role, 'super_user'::user_role)
    AND p.organization_id = acuvital_twinsphere_org_config.organization_id
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('org_admin'::user_role, 'super_user'::user_role)
    AND p.organization_id = acuvital_twinsphere_org_config.organization_id
  )
);

-- Allow org_admin/super_user to delete their organization's config
CREATE POLICY "Admins can delete organization config"
ON public.acuvital_twinsphere_org_config
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('org_admin'::user_role, 'super_user'::user_role)
    AND p.organization_id = acuvital_twinsphere_org_config.organization_id
  )
);