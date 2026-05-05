-- ============================================
-- PHASE 2 & 3: RLS CONSOLIDATION, AUDIT LOGGING & SECURITY HEADERS
-- ============================================

-- Step 1: Consolidate overlapping SELECT policies on profiles table
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Allow public read access to profiles" ON public.profiles;

-- Create single consolidated SELECT policy
CREATE POLICY "profiles_select_consolidated" ON public.profiles
FOR SELECT USING (
  auth.uid() = id
  OR public.is_admin_or_super_user()
  OR (
    public.is_medical_professional() AND
    EXISTS (
      SELECT 1 FROM public.patient_consents
      WHERE patient_id = profiles.id
      AND granted_to_user_id = auth.uid()
      AND status = 'active'
      AND (valid_until IS NULL OR valid_until > now())
    )
  )
);

-- Step 2: Enhanced audit logging for medical_teams (INSERT/UPDATE/DELETE only)
CREATE OR REPLACE FUNCTION public.log_medical_team_modifications()
RETURNS TRIGGER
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
    TG_OP || '_medical_team',
    'medical_teams',
    COALESCE(NEW.id, OLD.id)::text,
    jsonb_build_object(
      'operation', TG_OP,
      'provider_accessed', COALESCE(NEW.provider_name, OLD.provider_name),
      'sensitive_data_modified', true,
      'timestamp', now()
    )
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS audit_medical_team_modifications ON public.medical_teams;
CREATE TRIGGER audit_medical_team_modifications
AFTER INSERT OR UPDATE OR DELETE ON public.medical_teams
FOR EACH ROW
EXECUTE FUNCTION public.log_medical_team_modifications();

-- Step 3: Security monitoring dashboard view
CREATE OR REPLACE VIEW public.security_dashboard AS
SELECT 
  DATE_TRUNC('hour', created_at) as time_bucket,
  action,
  resource_type,
  COUNT(*) as event_count,
  COUNT(DISTINCT user_id) as unique_users
FROM public.security_audit_log
WHERE created_at > now() - interval '7 days'
GROUP BY time_bucket, action, resource_type
ORDER BY time_bucket DESC, event_count DESC;

-- Step 4: Function to detect abnormal access patterns
CREATE OR REPLACE FUNCTION public.detect_abnormal_access()
RETURNS TABLE(
  user_id UUID,
  access_count BIGINT,
  unique_resources BIGINT,
  risk_level TEXT,
  last_access TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sal.user_id,
    COUNT(*) as access_count,
    COUNT(DISTINCT sal.resource_id) as unique_resources,
    CASE 
      WHEN COUNT(*) > 1000 THEN 'CRITICAL'
      WHEN COUNT(*) > 500 THEN 'HIGH'
      WHEN COUNT(*) > 100 THEN 'MEDIUM'
      ELSE 'LOW'
    END as risk_level,
    MAX(sal.created_at) as last_access
  FROM public.security_audit_log sal
  WHERE sal.created_at > now() - interval '1 hour'
  GROUP BY sal.user_id
  HAVING COUNT(*) > 100
  ORDER BY access_count DESC;
END;
$$;

-- Step 5: Add security headers table for CSP configuration
CREATE TABLE IF NOT EXISTS public.security_headers_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  header_name TEXT NOT NULL,
  header_value TEXT NOT NULL,
  enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(header_name)
);

ALTER TABLE public.security_headers_config ENABLE ROW LEVEL SECURITY;

-- Only admins can manage security headers
CREATE POLICY "security_headers_admin_only" ON public.security_headers_config
FOR ALL USING (public.is_admin_or_super_user());

-- Insert default security headers
INSERT INTO public.security_headers_config (header_name, header_value, enabled) VALUES
  ('X-Content-Type-Options', 'nosniff', true),
  ('X-Frame-Options', 'DENY', true),
  ('X-XSS-Protection', '1; mode=block', true),
  ('Referrer-Policy', 'strict-origin-when-cross-origin', true),
  ('Strict-Transport-Security', 'max-age=31536000; includeSubDomains', true),
  ('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self)', true)
ON CONFLICT (header_name) DO NOTHING;