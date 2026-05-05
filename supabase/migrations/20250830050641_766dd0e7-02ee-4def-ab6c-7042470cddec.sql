-- SECURITY FIX: Critical database hardening migration (fixed)
-- Addresses RLS recursion, function security, and privilege escalation

-- 1. Remove the unsafe empty is_consent_valid() function
DROP FUNCTION IF EXISTS public.is_consent_valid();

-- 2. Drop and recreate secure role validation functions with proper search_path
DROP FUNCTION IF EXISTS public.has_role(uuid, user_role);

CREATE OR REPLACE FUNCTION public.has_role(p_user_id uuid, p_role user_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = p_user_id AND role = p_role
  );
$$;

CREATE OR REPLACE FUNCTION public.get_user_roles_secure(p_user_id uuid)
RETURNS TABLE(role user_role)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT ur.role FROM public.user_roles ur WHERE ur.user_id = p_user_id;
$$;

CREATE OR REPLACE FUNCTION public.email_exists_secure(p_email text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE contact_email = p_email
  );
$$;

-- 3. Update existing functions to use has_role and proper search_path
CREATE OR REPLACE FUNCTION public.is_admin_secure()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.has_role(auth.uid(), 'super_user') OR public.has_role(auth.uid(), 'org_admin');
$$;

CREATE OR REPLACE FUNCTION public.is_medical_provider_secure()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.has_role(auth.uid(), 'super_user') 
      OR public.has_role(auth.uid(), 'org_admin')
      OR public.has_role(auth.uid(), 'physician') 
      OR public.has_role(auth.uid(), 'nurse') 
      OR public.has_role(auth.uid(), 'pa_admin');
$$;