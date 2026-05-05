-- Fix RLS policies and create secure functions (corrected)

-- Create secure function to get user role (preventing infinite recursion)
CREATE OR REPLACE FUNCTION public.get_user_role_secure(p_user_id uuid)
RETURNS user_role
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT role FROM public.profiles WHERE id = p_user_id;
$$;

-- Create secure function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin_secure()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND role IN ('super_user', 'org_admin')
  );
$$;

-- Create secure function to check medical provider access
CREATE OR REPLACE FUNCTION public.is_medical_provider_secure()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND role IN ('super_user', 'org_admin', 'physician', 'nurse', 'pa_admin')
  );
$$;