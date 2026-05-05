
DROP POLICY IF EXISTS "Admins can insert code syncs" ON public.gidc_code_syncs;
DROP POLICY IF EXISTS "Admins can view code syncs" ON public.gidc_code_syncs;

CREATE POLICY "Admins can insert code syncs" ON public.gidc_code_syncs
  FOR INSERT TO authenticated
  WITH CHECK (is_elevated_admin());

CREATE POLICY "Admins can view code syncs" ON public.gidc_code_syncs
  FOR SELECT TO authenticated
  USING (is_elevated_admin());
