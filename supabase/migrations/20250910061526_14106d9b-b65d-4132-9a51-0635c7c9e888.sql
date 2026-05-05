-- CRITICAL SECURITY FIXES: Comprehensive hardening of RLS policies and database security (Fixed)

-- 1. DROP ALL OVERLY PERMISSIVE POLICIES and replace with secure ones
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow public read access" ON public.profiles;

-- 2. CREATE SECURE PROFILE ACCESS POLICY
CREATE POLICY "Secure profile access"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  auth.uid() = id OR 
  public.is_admin_or_super_user()
);

-- Update profile policy
CREATE POLICY "Users can update own profile"
ON public.profiles  
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- 3. FORCE ROW LEVEL SECURITY on all sensitive tables
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ai_biomarker_readings FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ai_ecg_analyses FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ai_dermatology_analyses FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ai_cognitive_assessments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ai_cancer_imaging_analyses FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ai_cancer_intelligence_analyses FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ai_document_intelligence FORCE ROW LEVEL SECURITY;
ALTER TABLE public.advanced_biomarkers_readings FORCE ROW LEVEL SECURITY;

-- 4. CREATE SECURE HELPER FUNCTIONS with proper search_path
CREATE OR REPLACE FUNCTION public.is_medical_professional()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND role IN ('physician', 'nurse', 'org_admin', 'super_user')
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_patient_data(patient_id uuid)
RETURNS boolean  
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT (
    auth.uid() = patient_id OR
    public.is_medical_professional() OR
    public.is_admin_or_super_user()
  );
$$;

-- 5. SECURE MEDICAL DATA ACCESS - only patients and authorized medical staff
DROP POLICY IF EXISTS "Medical team can view all readings" ON public.ai_biomarker_readings;
CREATE POLICY "Secure biomarker access"
ON public.ai_biomarker_readings
FOR SELECT
TO authenticated
USING (public.can_access_patient_data(user_id));

-- 6. SECURE FINANCIAL DATA ACCESS  
-- Create financial_health table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.financial_health (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  data jsonb DEFAULT '{}',
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.financial_health ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_health FORCE ROW LEVEL SECURITY;

CREATE POLICY "Own financial data only"
ON public.financial_health
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 7. CREATE AUDIT TRAIL for sensitive operations
CREATE OR REPLACE FUNCTION public.log_sensitive_access()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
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
    TG_OP,
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id)::text,
    jsonb_build_object(
      'timestamp', now(),
      'table', TG_TABLE_NAME,
      'operation', TG_OP
    )
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- 8. RATE LIMITING for security operations
CREATE OR REPLACE FUNCTION public.check_security_rate_limit()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  RETURN public.check_rate_limit(
    'security_ops:' || auth.uid()::text,
    10, -- 10 operations per minute
    60  -- 1 minute window
  );
END;
$$;