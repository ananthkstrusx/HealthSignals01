-- =====================================================
-- SECURITY FIX: Update security functions to use user_roles table
-- Fixes: profiles_role_column and function_search_path_mutable
-- =====================================================

-- Drop and recreate has_role function with proper search_path
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role::text = _role
  )
$$;

-- Update is_super_user to use user_roles table
CREATE OR REPLACE FUNCTION public.is_super_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(), 'super_user')
$$;

-- Update is_admin_user to use user_roles table  
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS boolean  
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
      AND role::text IN ('super_user', 'org_admin')
  )
$$;

-- Update is_medical_professional to use user_roles table
CREATE OR REPLACE FUNCTION public.is_medical_professional()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
      AND role::text IN ('physician', 'nurse', 'medical_provider', 'super_user', 'org_admin')
  )
$$;

-- Update is_elevated_admin with proper search_path
CREATE OR REPLACE FUNCTION public.is_elevated_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
      AND role::text IN ('super_user', 'org_admin', 'pa_admin')
  )
$$;

-- Update can_access_patient_data with proper search_path
CREATE OR REPLACE FUNCTION public.can_access_patient_data(patient_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    auth.uid() = patient_user_id OR 
    public.is_elevated_admin() OR
    public.is_medical_professional()
$$;

-- Drop and recreate get_user_role with proper return type and search_path
DROP FUNCTION IF EXISTS public.get_user_role(uuid);

CREATE FUNCTION public.get_user_role(user_id_param uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role::text
  FROM public.user_roles
  WHERE user_id = user_id_param
  ORDER BY 
    CASE role::text
      WHEN 'super_user' THEN 1
      WHEN 'org_admin' THEN 2
      WHEN 'pa_admin' THEN 3
      WHEN 'physician' THEN 4
      WHEN 'medical_provider' THEN 5
      WHEN 'nurse' THEN 6
      ELSE 99
    END
  LIMIT 1
$$;