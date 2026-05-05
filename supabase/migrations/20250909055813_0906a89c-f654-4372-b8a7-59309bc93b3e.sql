-- EMERGENCY SECURITY LOCKDOWN: Fix enum type and enable RLS on all medical data tables

-- 1. Create the app_role enum if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
        CREATE TYPE app_role AS ENUM ('super_user', 'org_admin', 'medical_provider', 'patient', 'trial_user');
    END IF;
END $$;

-- 2. Create user_role enum if it doesn't exist (used by some existing functions)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM ('super_user', 'org_admin', 'medical_provider', 'patient', 'trial_user');
    END IF;
END $$;

-- 3. Enable RLS on all critical medical tables that are missing it
ALTER TABLE IF EXISTS public.ai_genomics_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ai_genomics_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.genomic_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.neuropsychiatric_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.mood_journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.mental_wellbeing_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.financial_health ENABLE ROW LEVEL SECURITY;

-- 4. Create security definer functions to prevent recursive RLS issues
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
    AND role = ANY(ARRAY['medical_provider'::user_role, 'super_user'::user_role, 'org_admin'::user_role])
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

-- 5. Apply strict RLS policies for genomic data (using IF EXISTS to prevent errors)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ai_genomics_data') THEN
    DROP POLICY IF EXISTS "Secure genomic data access" ON public.ai_genomics_data;
    CREATE POLICY "Secure genomic data access" 
    ON public.ai_genomics_data FOR ALL
    USING (public.can_access_patient_data_secure(user_id))
    WITH CHECK (public.can_access_patient_data_secure(user_id));
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ai_genomics_analyses') THEN
    DROP POLICY IF EXISTS "Secure genomic analyses access" ON public.ai_genomics_analyses;
    CREATE POLICY "Secure genomic analyses access" 
    ON public.ai_genomics_analyses FOR ALL
    USING (public.can_access_patient_data_secure(user_id))
    WITH CHECK (public.can_access_patient_data_secure(user_id));
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'genomic_profiles') THEN
    DROP POLICY IF EXISTS "Secure genomic profiles access" ON public.genomic_profiles;
    CREATE POLICY "Secure genomic profiles access" 
    ON public.genomic_profiles FOR ALL
    USING (public.can_access_patient_data_secure(user_id))
    WITH CHECK (public.can_access_patient_data_secure(user_id));
  END IF;
END $$;

-- 6. Apply strict RLS policies for mental health data
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'neuropsychiatric_assessments') THEN
    DROP POLICY IF EXISTS "Secure neuropsych assessments access" ON public.neuropsychiatric_assessments;
    CREATE POLICY "Secure neuropsych assessments access" 
    ON public.neuropsychiatric_assessments FOR ALL
    USING (public.can_access_patient_data_secure(user_id))
    WITH CHECK (public.can_access_patient_data_secure(user_id));
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'mood_journal_entries') THEN
    DROP POLICY IF EXISTS "Secure mood journal access" ON public.mood_journal_entries;
    CREATE POLICY "Secure mood journal access" 
    ON public.mood_journal_entries FOR ALL
    USING (public.can_access_patient_data_secure(user_id))
    WITH CHECK (public.can_access_patient_data_secure(user_id));
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'mental_wellbeing_logs') THEN
    DROP POLICY IF EXISTS "Secure wellbeing logs access" ON public.mental_wellbeing_logs;
    CREATE POLICY "Secure wellbeing logs access" 
    ON public.mental_wellbeing_logs FOR ALL
    USING (public.can_access_patient_data_secure(user_id))
    WITH CHECK (public.can_access_patient_data_secure(user_id));
  END IF;
END $$;

-- 7. Apply strict RLS policies for financial health data
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'financial_health') THEN
    DROP POLICY IF EXISTS "Secure financial health access" ON public.financial_health;
    CREATE POLICY "Secure financial health access" 
    ON public.financial_health FOR ALL
    USING (public.can_access_patient_data_secure(user_id))
    WITH CHECK (public.can_access_patient_data_secure(user_id));
  END IF;
END $$;

-- 8. Fix search_path issues in existing SECURITY DEFINER functions
ALTER FUNCTION public.has_role(uuid, user_role) SET search_path = public;
ALTER FUNCTION public.is_admin_secure() SET search_path = public;
ALTER FUNCTION public.has_role_secure(uuid, user_role) SET search_path = public;
ALTER FUNCTION public.get_user_roles_secure() SET search_path = public;

-- 9. Create audit log for this security lockdown
INSERT INTO public.security_audit_log (
  user_id,
  action, 
  resource_type,
  resource_id,
  details
) VALUES (
  null,
  'EMERGENCY_RLS_LOCKDOWN_FIXED',
  'database_security',
  'all_medical_tables',
  jsonb_build_object(
    'action', 'Applied RLS policies to prevent medical data exposure',
    'enum_created', 'app_role and user_role enums',
    'tables_secured', array['ai_genomics_data', 'ai_genomics_analyses', 'genomic_profiles', 'neuropsychiatric_assessments', 'mood_journal_entries', 'mental_wellbeing_logs', 'financial_health'],
    'functions_fixed', array['has_role', 'is_admin_secure', 'has_role_secure', 'get_user_roles_secure'],
    'timestamp', now(),
    'issue', 'Recurring security vulnerabilities - 4th occurrence - FIXED'
  )
);