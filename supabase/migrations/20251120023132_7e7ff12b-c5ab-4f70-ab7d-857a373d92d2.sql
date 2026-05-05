-- SECURITY FIX: Update RLS policies to use user_roles table instead of profiles.role
-- This removes all dependencies on profiles.role so it can be safely dropped

-- 1. Update synthetic training data policies to use has_role()
DROP POLICY IF EXISTS "Super users can create synthetic cognitive training data" ON public.synthetic_cognitive_training_data;
CREATE POLICY "Super users can create synthetic cognitive training data"
ON public.synthetic_cognitive_training_data
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'super_user'));

DROP POLICY IF EXISTS "Super users can create synthetic dermatology training data" ON public.synthetic_dermatology_training_data;
CREATE POLICY "Super users can create synthetic dermatology training data"
ON public.synthetic_dermatology_training_data
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'super_user'));

DROP POLICY IF EXISTS "Super users can create synthetic lifestyle training data" ON public.synthetic_lifestyle_training_data;
CREATE POLICY "Super users can create synthetic lifestyle training data"
ON public.synthetic_lifestyle_training_data
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'super_user'));

DROP POLICY IF EXISTS "Super users can create synthetic symptom training data" ON public.synthetic_symptom_training_data;
CREATE POLICY "Super users can create synthetic symptom training data"
ON public.synthetic_symptom_training_data
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'super_user'));

-- 2. Update trial user permissions policy
DROP POLICY IF EXISTS "Admins can create trial user permissions" ON public.trial_user_permissions;
CREATE POLICY "Admins can create trial user permissions"
ON public.trial_user_permissions
FOR INSERT
TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'super_user') OR 
  public.has_role(auth.uid(), 'org_admin')
);

-- 3. Update rPPG audit logs policy
DROP POLICY IF EXISTS "Admin only access to rPPG audit logs" ON rppg.audit_logs;
CREATE POLICY "Admin only access to rPPG audit logs"
ON rppg.audit_logs
FOR ALL
TO authenticated
USING (
  public.has_role(auth.uid(), 'super_user') OR 
  public.has_role(auth.uid(), 'org_admin')
);

-- 4. Update patient_medical_team_consents policy
DROP POLICY IF EXISTS "Medical staff can view consents" ON public.patient_medical_team_consents;
CREATE POLICY "Medical staff can view consents"
ON public.patient_medical_team_consents
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'physician') OR
  public.has_role(auth.uid(), 'nurse') OR
  public.has_role(auth.uid(), 'pa_admin') OR
  public.has_role(auth.uid(), 'org_admin') OR
  public.has_role(auth.uid(), 'super_user')
);

-- 5. Update aibvm_comprehensive_biomarkers policy
DROP POLICY IF EXISTS "Secure AIBVM biomarkers update" ON public.aibvm_comprehensive_biomarkers;
CREATE POLICY "Secure AIBVM biomarkers update"
ON public.aibvm_comprehensive_biomarkers
FOR UPDATE
TO authenticated
USING (
  -- Owner can update
  created_by = auth.uid() 
  OR 
  -- Super users can update any
  public.has_role(auth.uid(), 'super_user')
  OR
  -- Org admins can update within their organization
  (
    public.has_role(auth.uid(), 'org_admin') AND
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND organization_id = aibvm_comprehensive_biomarkers.organization_id
    )
  )
);

-- 6. Now safely drop the profiles.role column
ALTER TABLE public.profiles DROP COLUMN IF EXISTS role;

-- 7. Add documentation comment
COMMENT ON TABLE public.profiles IS 'User profile information. Role information is stored in user_roles table for proper security isolation and to prevent privilege escalation attacks.';