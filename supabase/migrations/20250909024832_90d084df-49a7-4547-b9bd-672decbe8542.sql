-- SECURITY FIX: Medical data protection (Step 5)
-- Apply secure policies to cognitive and ECG analysis tables

-- Secure ai_cognitive_assessments
DROP POLICY IF EXISTS "Users can create their own cognitive assessments" ON public.ai_cognitive_assessments;
DROP POLICY IF EXISTS "Users can view their own cognitive assessments" ON public.ai_cognitive_assessments;

CREATE POLICY "Secure cognitive assessment data access"
ON public.ai_cognitive_assessments
FOR SELECT TO authenticated
USING (public.can_access_patient_data(user_id));

CREATE POLICY "Secure cognitive assessment data insert"
ON public.ai_cognitive_assessments
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id OR 
  public.is_medical_professional()
);

CREATE POLICY "Secure cognitive assessment data update"
ON public.ai_cognitive_assessments
FOR UPDATE TO authenticated
USING (public.can_access_patient_data(user_id))
WITH CHECK (public.can_access_patient_data(user_id));

CREATE POLICY "Secure cognitive assessment data delete"
ON public.ai_cognitive_assessments
FOR DELETE TO authenticated
USING (
  auth.uid() = user_id OR 
  public.is_admin_or_super_user()
);

-- Secure ai_ecg_analyses
DROP POLICY IF EXISTS "Users can create their own ECG analyses" ON public.ai_ecg_analyses;
DROP POLICY IF EXISTS "Users can update their own ECG analyses" ON public.ai_ecg_analyses;
DROP POLICY IF EXISTS "Users can view their own ECG analyses" ON public.ai_ecg_analyses;

CREATE POLICY "Secure ECG data access"
ON public.ai_ecg_analyses
FOR SELECT TO authenticated
USING (public.can_access_patient_data(user_id));

CREATE POLICY "Secure ECG data insert"
ON public.ai_ecg_analyses
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id OR 
  public.is_medical_professional()
);

CREATE POLICY "Secure ECG data update"
ON public.ai_ecg_analyses
FOR UPDATE TO authenticated
USING (public.can_access_patient_data(user_id))
WITH CHECK (public.can_access_patient_data(user_id));

CREATE POLICY "Secure ECG data delete"
ON public.ai_ecg_analyses
FOR DELETE TO authenticated
USING (
  auth.uid() = user_id OR 
  public.is_admin_or_super_user()
);