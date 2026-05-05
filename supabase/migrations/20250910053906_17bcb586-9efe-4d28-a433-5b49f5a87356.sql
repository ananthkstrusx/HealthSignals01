-- SECURITY FIX: Fix overly permissive profiles RLS policy
-- Remove the existing overly broad policy
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

-- Create a more restrictive policy that only allows users to see their own profile
-- and allows admins to see all profiles using server-side validation
CREATE POLICY "Users can view own profile and admins can view all" 
ON public.profiles 
FOR SELECT 
USING (
  auth.uid() = user_id OR 
  public.is_admin_secure(auth.uid())
);

-- SECURITY FIX: Ensure profiles table has proper RLS enabled
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create a secure function to check if user can view specific profile data
CREATE OR REPLACE FUNCTION public.can_view_profile_secure(profile_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  -- User can view their own profile or admin can view any profile
  RETURN auth.uid() = profile_user_id OR public.is_admin_secure(auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- Add audit logging for profile access
CREATE OR REPLACE FUNCTION public.log_profile_access()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.security_audit_log (
    user_id,
    action,
    resource_type,
    resource_id,
    details
  ) VALUES (
    auth.uid(),
    'profile_access',
    'profiles',
    NEW.user_id::text,
    jsonb_build_object(
      'accessed_user_id', NEW.user_id,
      'timestamp', now()
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for profile access logging
CREATE TRIGGER profile_access_audit
  AFTER SELECT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.log_profile_access();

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