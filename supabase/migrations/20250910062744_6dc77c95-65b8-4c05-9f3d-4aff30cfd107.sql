-- CRITICAL SECURITY FIXES - Part 1: Drop and recreate functions
-- Drop existing functions that conflict
DROP FUNCTION IF EXISTS public.get_user_roles_secure(uuid);
DROP FUNCTION IF EXISTS public.has_role_secure(uuid, user_role);
DROP FUNCTION IF EXISTS public.is_admin_secure();

-- Fix 1: Remove overly permissive profiles RLS policy
DROP POLICY IF EXISTS "Authenticated users only" ON public.profiles;

-- Create secure profiles policies
CREATE POLICY "Users can view own profile or admins can view all" ON public.profiles
FOR SELECT USING (
  (id = auth.uid()) OR public.is_admin_user()
);

CREATE POLICY "Users can update own profile or admins can update all" ON public.profiles
FOR UPDATE USING (
  (id = auth.uid()) OR public.is_admin_user()
);

CREATE POLICY "Users can only insert their own profile" ON public.profiles
FOR INSERT WITH CHECK (id = auth.uid());

-- Fix 2: Create secure role management functions with proper search_path
CREATE OR REPLACE FUNCTION public.get_user_roles_secure(p_user_id uuid)
RETURNS text[]
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT ARRAY(
    SELECT role::text 
    FROM public.user_roles 
    WHERE user_id = p_user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.has_role_secure(p_user_id uuid, p_role user_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'auth'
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
SET search_path = 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
    AND role IN ('super_user', 'org_admin')
  );
$$;