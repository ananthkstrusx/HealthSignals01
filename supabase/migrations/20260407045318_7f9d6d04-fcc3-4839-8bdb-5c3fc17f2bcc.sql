
-- FIX 1: Remove pa_admin from is_elevated_admin() to prevent privilege escalation
CREATE OR REPLACE FUNCTION public.is_elevated_admin()
  RETURNS boolean
  LANGUAGE sql
  STABLE SECURITY DEFINER
  SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
      AND role::text IN ('super_user', 'org_admin')
  )
$$;

-- FIX 2: Tighten GIDC overly permissive RLS policies to require admin roles

-- gidc_bug_fixes: UPDATE restricted to admin users
DROP POLICY IF EXISTS "Authenticated users can update bug fixes" ON public.gidc_bug_fixes;
CREATE POLICY "Admins can update bug fixes"
ON public.gidc_bug_fixes FOR UPDATE TO authenticated
USING (public.is_elevated_admin());

-- gidc_deployments: UPDATE restricted to the deployer or admin
DROP POLICY IF EXISTS "Authenticated users can update deployments" ON public.gidc_deployments;
CREATE POLICY "Deployer or admin can update deployments"
ON public.gidc_deployments FOR UPDATE TO authenticated
USING (auth.uid() = deployed_by OR public.is_elevated_admin());

-- gidc_module_manifests: INSERT/UPDATE/DELETE restricted to admin users
DROP POLICY IF EXISTS "Authenticated users can insert manifests" ON public.gidc_module_manifests;
CREATE POLICY "Admins can insert manifests"
ON public.gidc_module_manifests FOR INSERT TO authenticated
WITH CHECK (public.is_elevated_admin());

DROP POLICY IF EXISTS "Authenticated users can update manifests" ON public.gidc_module_manifests;
CREATE POLICY "Admins can update manifests"
ON public.gidc_module_manifests FOR UPDATE TO authenticated
USING (public.is_elevated_admin());

DROP POLICY IF EXISTS "Authenticated users can delete manifests" ON public.gidc_module_manifests;
CREATE POLICY "Admins can delete manifests"
ON public.gidc_module_manifests FOR DELETE TO authenticated
USING (public.is_elevated_admin());
