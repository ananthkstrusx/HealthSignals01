-- PHASE 1: CRITICAL SECURITY FIXES
-- Fix exposed medical data and implement role-based access control

-- 1. CRITICAL: Enable RLS on ecg_biomarker_trends (currently disabled!)
ALTER TABLE public.ecg_biomarker_trends ENABLE ROW LEVEL SECURITY;

-- 2. Fix ecg_biomarker_demographics: Remove email-based policy, add role-based
DROP POLICY IF EXISTS "Specific emails can view demographic analytics" ON public.ecg_biomarker_demographics;

CREATE POLICY "ML researchers and admins can view demographic analytics"
ON public.ecg_biomarker_demographics
FOR SELECT
TO authenticated
USING (
  public.has_ml_access(auth.uid()) OR 
  public.is_admin_or_super_user()
);

CREATE POLICY "Admins can manage demographic analytics"
ON public.ecg_biomarker_demographics
FOR ALL
TO authenticated
USING (public.is_admin_or_super_user())
WITH CHECK (public.is_admin_or_super_user());

-- 3. Add policies for nudging_model_performance (no user association - ML research data)
DROP POLICY IF EXISTS "ML researchers can manage nudging model performance" ON public.nudging_model_performance;

CREATE POLICY "ML researchers and admins can view model performance"
ON public.nudging_model_performance
FOR SELECT
TO authenticated
USING (
  public.has_ml_access(auth.uid()) OR 
  public.is_admin_or_super_user()
);

CREATE POLICY "ML researchers and admins can manage model performance"
ON public.nudging_model_performance
FOR INSERT
TO authenticated
WITH CHECK (
  public.has_ml_access(auth.uid()) OR 
  public.is_admin_or_super_user()
);

CREATE POLICY "ML researchers and admins can update model performance"
ON public.nudging_model_performance
FOR UPDATE
TO authenticated
USING (
  public.has_ml_access(auth.uid()) OR 
  public.is_admin_or_super_user()
);

-- 4. Add policies for nudging_synthetic_training_data (ML training data)
DROP POLICY IF EXISTS "ML researchers can manage nudging synthetic data" ON public.nudging_synthetic_training_data;

CREATE POLICY "ML researchers and admins can view synthetic data"
ON public.nudging_synthetic_training_data
FOR SELECT
TO authenticated
USING (
  public.has_ml_access(auth.uid()) OR 
  public.is_admin_or_super_user()
);

CREATE POLICY "ML researchers and admins can manage synthetic data"
ON public.nudging_synthetic_training_data
FOR ALL
TO authenticated
USING (
  public.has_ml_access(auth.uid()) OR 
  public.is_admin_or_super_user()
)
WITH CHECK (
  public.has_ml_access(auth.uid()) OR 
  public.is_admin_or_super_user()
);

-- 5. Add policies for security_scan_results (admin-only)
CREATE POLICY "Only admins can view security scan results"
ON public.security_scan_results
FOR SELECT
TO authenticated
USING (public.is_admin_or_super_user());

CREATE POLICY "Only admins can manage security scan results"
ON public.security_scan_results
FOR ALL
TO authenticated
USING (public.is_admin_or_super_user())
WITH CHECK (public.is_admin_or_super_user());