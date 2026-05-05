-- EMERGENCY SECURITY LOCKDOWN: Enable RLS on all medical data tables
-- and apply proper security policies to prevent data exposure

-- 1. Enable RLS on critical medical tables that are missing it
ALTER TABLE IF EXISTS public.ai_genomics_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ai_genomics_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.genomic_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.neuropsychiatric_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.mood_journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.mental_wellbeing_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.financial_health ENABLE ROW LEVEL SECURITY;

-- 2. Create security definer functions to prevent recursive RLS issues
CREATE OR REPLACE FUNCTION public.is_medical_professional_secure()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles 
    WHERE user_id = auth.uid() 
    AND role = ANY(ARRAY['medical_provider'::app_role, 'super_user'::app_role, 'org_admin'::app_role])
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_patient_data_secure(patient_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT (
    auth.uid() = patient_user_id OR 
    public.is_medical_professional_secure()
  );
$$;

-- 3. Apply strict RLS policies for genomic data
DROP POLICY IF EXISTS "Secure genomic data access" ON public.ai_genomics_data;
CREATE POLICY "Secure genomic data access" 
ON public.ai_genomics_data FOR ALL
USING (public.can_access_patient_data_secure(user_id))
WITH CHECK (public.can_access_patient_data_secure(user_id));

DROP POLICY IF EXISTS "Secure genomic analyses access" ON public.ai_genomics_analyses;
CREATE POLICY "Secure genomic analyses access" 
ON public.ai_genomics_analyses FOR ALL
USING (public.can_access_patient_data_secure(user_id))
WITH CHECK (public.can_access_patient_data_secure(user_id));

DROP POLICY IF EXISTS "Secure genomic profiles access" ON public.genomic_profiles;
CREATE POLICY "Secure genomic profiles access" 
ON public.genomic_profiles FOR ALL
USING (public.can_access_patient_data_secure(user_id))
WITH CHECK (public.can_access_patient_data_secure(user_id));

-- 4. Apply strict RLS policies for mental health data
DROP POLICY IF EXISTS "Secure neuropsych assessments access" ON public.neuropsychiatric_assessments;
CREATE POLICY "Secure neuropsych assessments access" 
ON public.neuropsychiatric_assessments FOR ALL
USING (public.can_access_patient_data_secure(user_id))
WITH CHECK (public.can_access_patient_data_secure(user_id));

DROP POLICY IF EXISTS "Secure mood journal access" ON public.mood_journal_entries;
CREATE POLICY "Secure mood journal access" 
ON public.mood_journal_entries FOR ALL
USING (public.can_access_patient_data_secure(user_id))
WITH CHECK (public.can_access_patient_data_secure(user_id));

DROP POLICY IF EXISTS "Secure wellbeing logs access" ON public.mental_wellbeing_logs;
CREATE POLICY "Secure wellbeing logs access" 
ON public.mental_wellbeing_logs FOR ALL
USING (public.can_access_patient_data_secure(user_id))
WITH CHECK (public.can_access_patient_data_secure(user_id));

-- 5. Apply strict RLS policies for financial health data
DROP POLICY IF EXISTS "Secure financial health access" ON public.financial_health;
CREATE POLICY "Secure financial health access" 
ON public.financial_health FOR ALL
USING (public.can_access_patient_data_secure(user_id))
WITH CHECK (public.can_access_patient_data_secure(user_id));

-- 6. Fix search_path issues in existing SECURITY DEFINER functions
ALTER FUNCTION public.has_role(uuid, app_role) SET search_path = public;
ALTER FUNCTION public.is_admin_secure() SET search_path = public;
ALTER FUNCTION public.has_role_secure(uuid, app_role) SET search_path = public;
ALTER FUNCTION public.get_user_roles_secure() SET search_path = public;

-- 7. Create audit log for this security lockdown
INSERT INTO public.security_audit_log (
  user_id,
  action, 
  resource_type,
  resource_id,
  details
) VALUES (
  null,
  'EMERGENCY_RLS_LOCKDOWN',
  'database_security',
  'all_medical_tables',
  jsonb_build_object(
    'action', 'Applied RLS policies to prevent medical data exposure',
    'tables_secured', array['ai_genomics_data', 'ai_genomics_analyses', 'genomic_profiles', 'neuropsychiatric_assessments', 'mood_journal_entries', 'mental_wellbeing_logs', 'financial_health'],
    'functions_fixed', array['has_role', 'is_admin_secure', 'has_role_secure', 'get_user_roles_secure'],
    'timestamp', now(),
    'issue', 'Recurring security vulnerabilities - 4th occurrence'
  )
);