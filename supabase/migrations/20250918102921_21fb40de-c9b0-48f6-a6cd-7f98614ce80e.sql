-- Phase 1: Healthcare Data Protection - Critical RLS Security Fixes
-- This migration implements strict patient-specific access controls

-- 1. Drop overly permissive policies that allow cross-user data access
DROP POLICY IF EXISTS "Medical team can view all readings" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Medical team can insert readings for any patient" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Medical team can update/delete any reading" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Medical team can delete any reading" ON public.ai_biomarker_readings;

-- 2. Create strict patient-only access for biomarker readings
CREATE POLICY "Patients can only view their own biomarker readings"
ON public.ai_biomarker_readings
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Patients can only insert their own biomarker readings"
ON public.ai_biomarker_readings
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Patients can only update their own biomarker readings"
ON public.ai_biomarker_readings
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 3. Add consent-based access for medical team members
CREATE POLICY "Medical team can access with valid consent"
ON public.ai_biomarker_readings
FOR SELECT
USING (
  auth.uid() = user_id OR 
  EXISTS (
    SELECT 1 FROM public.patient_consents pc
    WHERE pc.patient_id = ai_biomarker_readings.user_id
    AND pc.granted_to_user_id = auth.uid()
    AND pc.status = 'active'
    AND (pc.valid_until IS NULL OR pc.valid_until > now())
    AND (pc.scope = 'full' OR pc.custom_scope->>'biomarkers' = 'true')
  )
);

-- 4. Secure family history data - patient-only access
DROP POLICY IF EXISTS "Users can view family history" ON public.family_history;
DROP POLICY IF EXISTS "Users can create family history" ON public.family_history;
DROP POLICY IF EXISTS "Users can update family history" ON public.family_history;

CREATE POLICY "Patients can only access their own family history"
ON public.family_history
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 5. Secure social history data - patient-only access
DROP POLICY IF EXISTS "Users can view social history" ON public.social_history;
DROP POLICY IF EXISTS "Users can create social history" ON public.social_history;
DROP POLICY IF EXISTS "Users can update social history" ON public.social_history;

CREATE POLICY "Patients can only access their own social history"
ON public.social_history
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 6. Add consent-based access for medical team to family and social history
CREATE POLICY "Medical team can access family history with consent"
ON public.family_history
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.patient_consents pc
    WHERE pc.patient_id = family_history.user_id
    AND pc.granted_to_user_id = auth.uid()
    AND pc.status = 'active'
    AND (pc.valid_until IS NULL OR pc.valid_until > now())
    AND (pc.scope = 'full' OR pc.custom_scope->>'family_history' = 'true')
  )
);

CREATE POLICY "Medical team can access social history with consent"
ON public.social_history
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.patient_consents pc
    WHERE pc.patient_id = social_history.user_id
    AND pc.granted_to_user_id = auth.uid()
    AND pc.status = 'active'
    AND (pc.valid_until IS NULL OR pc.valid_until > now())
    AND (pc.scope = 'full' OR pc.custom_scope->>'social_history' = 'true')
  )
);

-- 7. Create audit logging function for sensitive data access
CREATE OR REPLACE FUNCTION public.log_sensitive_data_access()
RETURNS TRIGGER AS $$
BEGIN
  -- Log access to sensitive medical data
  INSERT INTO public.security_audit_log (
    user_id,
    action,
    resource_type,
    resource_id,
    details
  ) VALUES (
    auth.uid(),
    'sensitive_data_access',
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id)::text,
    jsonb_build_object(
      'table', TG_TABLE_NAME,
      'operation', TG_OP,
      'patient_id', COALESCE(NEW.user_id, OLD.user_id),
      'timestamp', now(),
      'is_self_access', auth.uid() = COALESCE(NEW.user_id, OLD.user_id)
    )
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;

-- 8. Add audit triggers to sensitive tables
CREATE TRIGGER audit_biomarker_access
  AFTER SELECT OR INSERT OR UPDATE OR DELETE ON public.ai_biomarker_readings
  FOR EACH ROW EXECUTE FUNCTION public.log_sensitive_data_access();

CREATE TRIGGER audit_family_history_access
  AFTER SELECT OR INSERT OR UPDATE OR DELETE ON public.family_history
  FOR EACH ROW EXECUTE FUNCTION public.log_sensitive_data_access();

CREATE TRIGGER audit_social_history_access
  AFTER SELECT OR INSERT OR UPDATE OR DELETE ON public.social_history
  FOR EACH ROW EXECUTE FUNCTION public.log_sensitive_data_access();

-- 9. Create function to validate medical team permissions
CREATE OR REPLACE FUNCTION public.validate_medical_team_access(patient_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  -- Only allow access if user has valid consent or is the patient
  RETURN (
    auth.uid() = patient_id OR
    EXISTS (
      SELECT 1 FROM public.patient_consents
      WHERE patient_id = validate_medical_team_access.patient_id
      AND granted_to_user_id = auth.uid()
      AND status = 'active'
      AND (valid_until IS NULL OR valid_until > now())
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;

-- 10. Add encryption support for sensitive fields (prepare for field-level encryption)
CREATE OR REPLACE FUNCTION public.encrypt_sensitive_field(field_value TEXT)
RETURNS TEXT AS $$
BEGIN
  -- Placeholder for field-level encryption implementation
  -- This will be implemented with proper encryption keys in production
  RETURN field_value;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;