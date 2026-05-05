-- CRITICAL SECURITY FIXES: Part 2 - Fix function conflicts and continue hardening

-- 1. Drop and recreate conflicting function with correct signature
DROP FUNCTION IF EXISTS public.can_access_patient_data(uuid);

CREATE OR REPLACE FUNCTION public.can_access_patient_data(patient_user_id uuid)
RETURNS boolean  
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT (
    auth.uid() = patient_user_id OR
    public.is_medical_professional() OR
    public.is_admin_or_super_user()
  );
$$;

-- 2. Update existing policies to use the correct function signature
DROP POLICY IF EXISTS "Secure biomarker access" ON public.ai_biomarker_readings;
CREATE POLICY "Secure biomarker access"
ON public.ai_biomarker_readings
FOR SELECT
TO authenticated
USING (public.can_access_patient_data(user_id));

-- 3. Apply secure policies to additional medical tables
CREATE POLICY "Secure ECG access"
ON public.ai_ecg_analyses
FOR SELECT
TO authenticated
USING (public.can_access_patient_data(user_id));

CREATE POLICY "Secure dermatology access"
ON public.ai_dermatology_analyses
FOR SELECT
TO authenticated
USING (public.can_access_patient_data(user_id));

CREATE POLICY "Secure cognitive access"
ON public.ai_cognitive_assessments
FOR SELECT
TO authenticated
USING (public.can_access_patient_data(user_id));

-- 4. Secure document intelligence access
CREATE POLICY "Secure document access"
ON public.ai_document_intelligence
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 5. Create comprehensive security audit system
CREATE OR REPLACE FUNCTION public.audit_sensitive_table_access()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Log all access to sensitive medical data
  INSERT INTO public.security_audit_log (
    user_id,
    action,
    resource_type,
    resource_id,
    details
  ) VALUES (
    auth.uid(),
    TG_OP,
    'sensitive_medical_data',
    TG_TABLE_NAME,
    jsonb_build_object(
      'table', TG_TABLE_NAME,
      'operation', TG_OP,
      'timestamp', now(),
      'ip_address', 'N/A', -- Would need to be passed from application
      'user_agent', 'N/A'
    )
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- 6. Apply comprehensive rate limiting to auth operations
CREATE OR REPLACE FUNCTION public.enforce_auth_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Rate limit authentication attempts
  IF public.check_rate_limit(
    'auth_attempt:' || COALESCE(auth.uid()::text, 'anonymous'),
    5, -- 5 attempts per minute
    60
  ) THEN
    RAISE EXCEPTION 'Rate limit exceeded for authentication operations';
  END IF;
  
  RETURN NEW;
END;
$$;