-- SECURITY FIX Part 2: Create function and policies (only for existing tables)

-- 1. Create function to check ML/research access
CREATE OR REPLACE FUNCTION public.has_ml_access(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = p_user_id
    AND role IN ('super_user', 'org_admin', 'ml_researcher')
  );
$$;

-- 2. Add RLS policies to ecg_biomarker_trends (CRITICAL FIX)
CREATE POLICY "Users can view their own ECG biomarker trends"
ON public.ecg_biomarker_trends FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Medical team can view with consent"
ON public.ecg_biomarker_trends FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.patient_consents
    WHERE patient_id = ecg_biomarker_trends.user_id
    AND granted_to_user_id = auth.uid()
    AND status = 'active'
    AND (valid_until IS NULL OR valid_until > now())
  )
);

CREATE POLICY "Users can create their own ECG biomarker trends"
ON public.ecg_biomarker_trends FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ECG biomarker trends"
ON public.ecg_biomarker_trends FOR UPDATE
USING (auth.uid() = user_id);

-- 3. Add RLS to ecg_clinical_rules
CREATE POLICY "Admins and ML researchers can manage ECG clinical rules"
ON public.ecg_clinical_rules FOR ALL
USING (public.has_ml_access(auth.uid()));

-- 4. Add RLS to hrv_ml_training_sessions
CREATE POLICY "ML researchers can manage HRV training sessions"
ON public.hrv_ml_training_sessions FOR ALL
USING (public.has_ml_access(auth.uid()));

-- 5. Add RLS to proprietary_rppg_access
CREATE POLICY "Users can view their own rPPG access"
ON public.proprietary_rppg_access FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage rPPG access"
ON public.proprietary_rppg_access FOR ALL
USING (public.is_admin_or_super_user());

-- 6. Update synthetic_ecg_dataset policies to use role-based access
DROP POLICY IF EXISTS "ML training access for allowed emails" ON public.synthetic_ecg_dataset;
DROP POLICY IF EXISTS "ML researchers can delete synthetic ECG data" ON public.synthetic_ecg_dataset;
DROP POLICY IF EXISTS "ML researchers can insert synthetic ECG data" ON public.synthetic_ecg_dataset;
DROP POLICY IF EXISTS "ML researchers can update synthetic ECG data" ON public.synthetic_ecg_dataset;

CREATE POLICY "ML researchers can manage synthetic ECG data"
ON public.synthetic_ecg_dataset FOR ALL
USING (public.has_ml_access(auth.uid()));

-- 7. Update ecg_biomarker_demographics policies
DROP POLICY IF EXISTS "ML training access for allowed emails" ON public.ecg_biomarker_demographics;

CREATE POLICY "ML researchers can view ECG biomarker demographics"
ON public.ecg_biomarker_demographics FOR SELECT
USING (public.has_ml_access(auth.uid()));

-- 8. Update ai_cancer_llm_tuning_sessions policies
DROP POLICY IF EXISTS "LLM tuning delete for allowed emails" ON public.ai_cancer_llm_tuning_sessions;
DROP POLICY IF EXISTS "LLM tuning insert for allowed emails" ON public.ai_cancer_llm_tuning_sessions;
DROP POLICY IF EXISTS "LLM tuning select for allowed emails" ON public.ai_cancer_llm_tuning_sessions;
DROP POLICY IF EXISTS "LLM tuning update for allowed emails" ON public.ai_cancer_llm_tuning_sessions;

CREATE POLICY "ML researchers can manage cancer LLM tuning sessions"
ON public.ai_cancer_llm_tuning_sessions FOR ALL
USING (
  auth.uid() = user_id AND public.has_ml_access(auth.uid())
);

-- 9. Add audit logging for ML access
CREATE OR REPLACE FUNCTION public.log_ml_access()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
BEGIN
  INSERT INTO public.security_audit_log (
    user_id,
    action,
    resource_type,
    resource_id,
    details
  ) VALUES (
    auth.uid(),
    'ml_data_access',
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id)::text,
    jsonb_build_object(
      'operation', TG_OP,
      'timestamp', now(),
      'has_ml_access', public.has_ml_access(auth.uid())
    )
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Apply audit logging to sensitive ML tables
DROP TRIGGER IF EXISTS audit_synthetic_ecg_access ON public.synthetic_ecg_dataset;
CREATE TRIGGER audit_synthetic_ecg_access
  AFTER INSERT OR UPDATE OR DELETE ON public.synthetic_ecg_dataset
  FOR EACH ROW EXECUTE FUNCTION public.log_ml_access();

DROP TRIGGER IF EXISTS audit_hrv_training_access ON public.hrv_ml_training_sessions;
CREATE TRIGGER audit_hrv_training_access
  AFTER INSERT OR UPDATE OR DELETE ON public.hrv_ml_training_sessions
  FOR EACH ROW EXECUTE FUNCTION public.log_ml_access();