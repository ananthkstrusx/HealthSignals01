-- SECURITY FIX: Add RLS policies to population health tables
-- These tables had RLS enabled but no policies, allowing no access

-- ============================================
-- population_health_carelink
-- ============================================
CREATE POLICY "Users can view their own carelink data"
ON public.population_health_carelink
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own carelink data"
ON public.population_health_carelink
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own carelink data"
ON public.population_health_carelink
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Medical staff can view carelink data with consent"
ON public.population_health_carelink
FOR SELECT
TO authenticated
USING (
  public.is_medical_staff() AND 
  public.can_access_patient_data(user_id)
);

-- ============================================
-- population_health_cloud_analysis
-- ============================================
CREATE POLICY "Users can view their own cloud analysis"
ON public.population_health_cloud_analysis
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own cloud analysis"
ON public.population_health_cloud_analysis
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own cloud analysis"
ON public.population_health_cloud_analysis
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Medical staff can view cloud analysis with consent"
ON public.population_health_cloud_analysis
FOR SELECT
TO authenticated
USING (
  public.is_medical_staff() AND 
  public.can_access_patient_data(user_id)
);

-- ============================================
-- population_health_edge_triage
-- ============================================
CREATE POLICY "Users can view their own edge triage"
ON public.population_health_edge_triage
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own edge triage"
ON public.population_health_edge_triage
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own edge triage"
ON public.population_health_edge_triage
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Medical staff can view edge triage with consent"
ON public.population_health_edge_triage
FOR SELECT
TO authenticated
USING (
  public.is_medical_staff() AND 
  public.can_access_patient_data(user_id)
);

-- ============================================
-- population_health_patient_intake
-- ============================================
CREATE POLICY "Users can view their own patient intake"
ON public.population_health_patient_intake
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own patient intake"
ON public.population_health_patient_intake
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own patient intake"
ON public.population_health_patient_intake
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Medical staff can view patient intake with consent"
ON public.population_health_patient_intake
FOR SELECT
TO authenticated
USING (
  public.is_medical_staff() AND 
  public.can_access_patient_data(user_id)
);

-- ============================================
-- population_health_synthetic_dataset
-- SECURITY NOTE: This is synthetic training data (no real patients)
-- Only ML researchers and admins should have access
-- ============================================
CREATE POLICY "Admins can view synthetic dataset"
ON public.population_health_synthetic_dataset
FOR SELECT
TO authenticated
USING (public.is_admin_or_super_user());

CREATE POLICY "Admins can insert synthetic data"
ON public.population_health_synthetic_dataset
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY "Admins can update synthetic data"
ON public.population_health_synthetic_dataset
FOR UPDATE
TO authenticated
USING (public.is_admin_or_super_user())
WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY "Admins can delete synthetic data"
ON public.population_health_synthetic_dataset
FOR DELETE
TO authenticated
USING (public.is_admin_or_super_user());

-- ============================================
-- population_health_vitals_biomarkers
-- ============================================
CREATE POLICY "Users can view their own vitals and biomarkers"
ON public.population_health_vitals_biomarkers
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own vitals and biomarkers"
ON public.population_health_vitals_biomarkers
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own vitals and biomarkers"
ON public.population_health_vitals_biomarkers
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Medical staff can view vitals and biomarkers with consent"
ON public.population_health_vitals_biomarkers
FOR SELECT
TO authenticated
USING (
  public.is_medical_staff() AND 
  public.can_access_patient_data(user_id)
);

-- Log security fix in audit log
INSERT INTO public.security_audit_log (
  user_id,
  action,
  resource_type,
  details
) VALUES (
  NULL,
  'rls_policies_added',
  'population_health_tables',
  jsonb_build_object(
    'tables_secured', ARRAY[
      'population_health_carelink',
      'population_health_cloud_analysis',
      'population_health_edge_triage',
      'population_health_patient_intake',
      'population_health_synthetic_dataset',
      'population_health_vitals_biomarkers'
    ],
    'policies_per_table', 4,
    'security_fix', 'Phase 1 Critical Fix - Missing RLS Policies',
    'note', 'Synthetic dataset restricted to admins only (no real patient data)',
    'timestamp', now()
  )
);