-- CRITICAL SECURITY FIX: Fix RLS policies and SECURITY DEFINER functions

-- Fix UserRole type and SecureRoute compatibility
-- First, drop problematic RLS policies on user_roles
DROP POLICY IF EXISTS "Users can manage their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Super users can manage roles" ON public.user_roles; 
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;

-- Create safe RLS policies for user_roles
CREATE POLICY "Users can view their own roles" 
ON public.user_roles 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles" 
ON public.user_roles 
FOR SELECT 
USING (public.is_admin_secure());

CREATE POLICY "Admins can manage all roles" 
ON public.user_roles 
FOR ALL 
USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- Lock down profiles table to prevent privilege escalation
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Super users can view all profiles" ON public.profiles;

-- Create secure profiles policies
CREATE POLICY "Users can view their own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" 
ON public.profiles 
FOR SELECT 
USING (public.is_admin_secure());

CREATE POLICY "Users can update non-sensitive profile fields" 
ON public.profiles 
FOR UPDATE 
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id AND 
  -- Prevent role and organization changes by non-admins
  NEW.role = OLD.role AND 
  NEW.organization_id = OLD.organization_id
);

CREATE POLICY "Admins can update any profile" 
ON public.profiles 
FOR UPDATE 
USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

CREATE POLICY "System can insert profiles" 
ON public.profiles 
FOR INSERT 
WITH CHECK (auth.uid() = id OR public.is_admin_secure());

-- Harden SECURITY DEFINER functions with search_path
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

CREATE OR REPLACE FUNCTION public.get_user_roles_secure(p_user_id uuid)
RETURNS TABLE(role user_role)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT ur.role FROM public.user_roles ur WHERE ur.user_id = p_user_id;
$$;

CREATE OR REPLACE FUNCTION public.get_user_role_secure(p_user_id uuid)
RETURNS user_role
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT role FROM public.profiles WHERE id = p_user_id;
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