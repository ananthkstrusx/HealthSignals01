-- SECURITY FIX: Medical data protection (Step 3)
-- Apply secure policies to remaining critical medical tables

-- Secure ai_cancer_imaging_analyses
DROP POLICY IF EXISTS "Users can create their own cancer imaging analyses" ON public.ai_cancer_imaging_analyses;
DROP POLICY IF EXISTS "Users can update their own cancer imaging analyses" ON public.ai_cancer_imaging_analyses;
DROP POLICY IF EXISTS "Users can view their own cancer imaging analyses" ON public.ai_cancer_imaging_analyses;

CREATE POLICY "Secure cancer imaging data access"
ON public.ai_cancer_imaging_analyses
FOR SELECT TO authenticated
USING (public.can_access_patient_data(user_id));

CREATE POLICY "Secure cancer imaging data insert"
ON public.ai_cancer_imaging_analyses
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id OR 
  public.is_medical_professional()
);

CREATE POLICY "Secure cancer imaging data update"
ON public.ai_cancer_imaging_analyses
FOR UPDATE TO authenticated
USING (public.can_access_patient_data(user_id))
WITH CHECK (public.can_access_patient_data(user_id));

CREATE POLICY "Secure cancer imaging data delete"
ON public.ai_cancer_imaging_analyses
FOR DELETE TO authenticated
USING (
  auth.uid() = user_id OR 
  public.is_admin_or_super_user()
);