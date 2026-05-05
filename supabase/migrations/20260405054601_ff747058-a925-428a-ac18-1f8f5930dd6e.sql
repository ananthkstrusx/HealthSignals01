-- Fix 1: Restrict forecast_physician_validations INSERT to medical/clinical roles only
DROP POLICY IF EXISTS "Authenticated users can insert validations" ON public.forecast_physician_validations;
CREATE POLICY "Medical staff can insert validations"
  ON public.forecast_physician_validations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'physician') OR
    public.has_role(auth.uid(), 'nurse') OR
    public.has_role(auth.uid(), 'pa_admin') OR
    public.has_role(auth.uid(), 'medical_provider') OR
    public.has_role(auth.uid(), 'super_user')
  );

-- Fix 2: Remove overly permissive UPDATE on pllm_snapshot_ingestion (read-only snapshots)
DROP POLICY IF EXISTS "Authenticated users can update snapshot ingestion" ON public.pllm_snapshot_ingestion;
CREATE POLICY "Privileged users can update snapshot ingestion"
  ON public.pllm_snapshot_ingestion
  FOR UPDATE
  TO authenticated
  USING (public.is_privileged_user(auth.uid()))
  WITH CHECK (public.is_privileged_user(auth.uid()));