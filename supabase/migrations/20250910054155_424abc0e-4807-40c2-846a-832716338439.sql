-- SECURITY FIX: Create missing security functions first
CREATE OR REPLACE FUNCTION public.is_admin_secure(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  -- Server-side validation for admin status
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = user_id 
    AND role IN ('super_user', 'org_admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- Create function to check if user is medical staff
CREATE OR REPLACE FUNCTION public.is_medical_staff_secure(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = user_id 
    AND role IN ('physician', 'nurse', 'pa_admin', 'medical_provider')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- Fix overly permissive profiles RLS policy
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

-- Create restrictive policy using server-side validation
CREATE POLICY "Users can view own profile and admins can view all" 
ON public.profiles 
FOR SELECT 
USING (
  auth.uid() = id OR 
  public.is_admin_secure(auth.uid())
);

-- SECURITY FIX: Create automated security monitoring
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