-- SECURITY FIX: Medical data protection (Step 4 - Batch 1)
-- Apply secure policies to cancer intelligence analyses

-- Secure ai_cancer_intelligence_analyses
DROP POLICY IF EXISTS "Users can create their own cancer analyses" ON public.ai_cancer_intelligence_analyses;
DROP POLICY IF EXISTS "Users can update their own cancer analyses" ON public.ai_cancer_intelligence_analyses;
DROP POLICY IF EXISTS "Users can view their own cancer analyses" ON public.ai_cancer_intelligence_analyses;

CREATE POLICY "Secure cancer intelligence data access"
ON public.ai_cancer_intelligence_analyses
FOR SELECT TO authenticated
USING (public.can_access_patient_data(user_id));

CREATE POLICY "Secure cancer intelligence data insert"
ON public.ai_cancer_intelligence_analyses
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id OR 
  public.is_medical_professional()
);

CREATE POLICY "Secure cancer intelligence data update"
ON public.ai_cancer_intelligence_analyses
FOR UPDATE TO authenticated
USING (public.can_access_patient_data(user_id))
WITH CHECK (public.can_access_patient_data(user_id));

CREATE POLICY "Secure cancer intelligence data delete"
ON public.ai_cancer_intelligence_analyses
FOR DELETE TO authenticated
USING (
  auth.uid() = user_id OR 
  public.is_admin_or_super_user()
);