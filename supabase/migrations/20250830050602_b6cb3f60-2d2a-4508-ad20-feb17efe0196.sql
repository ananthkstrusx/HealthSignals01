-- SECURITY FIX: Critical database hardening migration
-- Addresses RLS recursion, function security, and privilege escalation

-- 1. Remove the unsafe empty is_consent_valid() function
DROP FUNCTION IF EXISTS public.is_consent_valid();

-- 2. Create secure role validation functions with proper search_path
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

-- 3. Fix existing functions with search_path hardening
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

-- 4. Remove recursive RLS policies on user_roles and replace with secure ones
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can manage own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admin users can manage all roles" ON public.user_roles;

-- New secure RLS policies for user_roles
CREATE POLICY "Users can view own roles secure" 
ON public.user_roles FOR SELECT 
USING (user_id = auth.uid());

CREATE POLICY "Admins can view all roles secure" 
ON public.user_roles FOR SELECT 
USING (public.is_admin_secure());

CREATE POLICY "Admins can manage all roles secure" 
ON public.user_roles FOR ALL 
USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- 5. Secure profiles table to prevent privilege escalation
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admin access to all profiles" ON public.profiles;

CREATE POLICY "Users can view own profile secure" 
ON public.profiles FOR SELECT 
USING (id = auth.uid() OR public.is_admin_secure());

CREATE POLICY "Users can update own profile limited" 
ON public.profiles FOR UPDATE 
USING (id = auth.uid())
WITH CHECK (
  id = auth.uid() AND 
  -- Prevent non-admins from changing critical fields
  (OLD.role = NEW.role OR public.is_admin_secure()) AND
  (OLD.organization_id = NEW.organization_id OR public.is_admin_secure())
);

CREATE POLICY "Admins can manage all profiles" 
ON public.profiles FOR ALL 
USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- 6. Secure disease_progression_settings to prevent API token exposure
ALTER TABLE public.disease_progression_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own disease settings" 
ON public.disease_progression_settings FOR ALL 
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can view all disease settings" 
ON public.disease_progression_settings FOR SELECT 
USING (public.is_admin_secure());