-- SECURITY FIX: Fix overly permissive profiles RLS policy
-- Remove the existing overly broad policy that allows viewing all profiles
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

-- Create a more restrictive policy using the correct column name (id not user_id)
CREATE POLICY "Users can view own profile and admins can view all" 
ON public.profiles 
FOR SELECT 
USING (
  auth.uid() = id OR 
  public.is_admin_secure(auth.uid())
);

-- SECURITY FIX: Create automated security monitoring function
CREATE OR REPLACE FUNCTION public.check_security_violations()
RETURNS TABLE(
  violation_type TEXT,
  table_name TEXT,
  policy_name TEXT,
  severity TEXT,
  description TEXT
) AS $$
BEGIN
  -- Check for tables without RLS
  RETURN QUERY
  SELECT 
    'missing_rls'::TEXT,
    t.tablename::TEXT,
    NULL::TEXT,
    'CRITICAL'::TEXT,
    'Table does not have Row Level Security enabled'::TEXT
  FROM pg_tables t
  LEFT JOIN pg_class c ON c.relname = t.tablename
  WHERE t.schemaname = 'public'
    AND NOT c.relrowsecurity;

  -- Check for overly permissive policies
  RETURN QUERY
  SELECT 
    'permissive_policy'::TEXT,
    pol.tablename::TEXT,
    pol.policyname::TEXT,
    'HIGH'::TEXT,
    'Policy may be overly permissive - uses TRUE condition'::TEXT
  FROM pg_policies pol
  WHERE pol.schemaname = 'public'
    AND (pol.qual ILIKE '%true%' OR pol.with_check ILIKE '%true%');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- SECURITY FIX: Create security audit table for monitoring violations
CREATE TABLE IF NOT EXISTS public.security_violation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  violation_type TEXT NOT NULL,
  severity TEXT NOT NULL,
  description TEXT NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  detected_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'false_positive'))
);

-- Enable RLS on security logs
ALTER TABLE public.security_violation_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can access security violation logs
CREATE POLICY "Admins can manage security violation logs"
ON public.security_violation_logs
FOR ALL
USING (public.is_admin_secure(auth.uid()))
WITH CHECK (public.is_admin_secure(auth.uid()));

-- SECURITY FIX: Create automated security scan trigger
CREATE OR REPLACE FUNCTION public.automated_security_scan()
RETURNS TRIGGER AS $$
DECLARE
  violation_record RECORD;
BEGIN
  -- Run security violation check on policy changes
  FOR violation_record IN 
    SELECT * FROM public.check_security_violations()
  LOOP
    -- Log any violations found
    INSERT INTO public.security_violation_logs (
      violation_type,
      severity,
      description,
      details
    ) VALUES (
      violation_record.violation_type,
      violation_record.severity,
      violation_record.description,
      jsonb_build_object(
        'table_name', violation_record.table_name,
        'policy_name', violation_record.policy_name,
        'scan_trigger', 'automated',
        'timestamp', now()
      )
    )
    ON CONFLICT DO NOTHING;
  END LOOP;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;