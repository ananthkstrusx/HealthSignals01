-- Add INSERT policy for gidc_audit_logs (currently only has SELECT)
CREATE POLICY "Authenticated users can insert audit logs"
ON public.gidc_audit_logs FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Add broader policies for gidc_deployments
-- SELECT: all authenticated users can view deployments
CREATE POLICY "Authenticated users can view deployments"
ON public.gidc_deployments FOR SELECT TO authenticated USING (true);

-- INSERT: authenticated users can create deployments they own
CREATE POLICY "Authenticated users can insert deployments"
ON public.gidc_deployments FOR INSERT TO authenticated
WITH CHECK (auth.uid() = deployed_by);

-- UPDATE: authenticated users can update deployments
CREATE POLICY "Authenticated users can update deployments"
ON public.gidc_deployments FOR UPDATE TO authenticated USING (true);

-- Also add SELECT policy for gidc_audit_logs for all authenticated users
CREATE POLICY "Authenticated users can view audit logs"
ON public.gidc_audit_logs FOR SELECT TO authenticated USING (true);

-- Add SELECT policy for gidc_module_manifests for all authenticated users
CREATE POLICY "Authenticated users can view manifests"
ON public.gidc_module_manifests FOR SELECT TO authenticated USING (true);

-- Add INSERT policy for gidc_module_manifests
CREATE POLICY "Authenticated users can insert manifests"
ON public.gidc_module_manifests FOR INSERT TO authenticated
WITH CHECK (true);

-- Add UPDATE policy for gidc_module_manifests
CREATE POLICY "Authenticated users can update manifests"
ON public.gidc_module_manifests FOR UPDATE TO authenticated USING (true);

-- Add DELETE policy for gidc_module_manifests (needed for cleanup)
CREATE POLICY "Authenticated users can delete manifests"
ON public.gidc_module_manifests FOR DELETE TO authenticated USING (true);