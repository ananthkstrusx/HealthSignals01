-- Clean up conflicting RLS policies and fix critical security issues

-- Drop ALL user_roles policies first
DROP POLICY IF EXISTS "secure_user_roles_select_own" ON public.user_roles;
DROP POLICY IF EXISTS "secure_user_roles_admin_all" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can manage all user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Only admins can delete roles" ON public.user_roles;
DROP POLICY IF EXISTS "Only admins can insert roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view their roles" ON public.user_roles;

-- Create single secure user_roles policy
CREATE POLICY "user_roles_secure_access" ON public.user_roles
FOR ALL USING (
  user_id = auth.uid() OR 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  )
);

-- Clean up billing_prep duplicate policies
DROP POLICY IF EXISTS "secure_billing_prep_patient_select" ON public.billing_prep;
DROP POLICY IF EXISTS "secure_billing_prep_admin_all" ON public.billing_prep;

-- Clean up care_plans duplicate policies  
DROP POLICY IF EXISTS "secure_care_plans_patient_select" ON public.care_plans;
DROP POLICY IF EXISTS "secure_care_plans_admin_all" ON public.care_plans;

-- Clean up device_provisions duplicate policies
DROP POLICY IF EXISTS "secure_device_provisions_patient_select" ON public.device_provisions;
DROP POLICY IF EXISTS "secure_device_provisions_admin_all" ON public.device_provisions;

-- Clean up langgraph_workflows duplicate policies
DROP POLICY IF EXISTS "secure_workflows_admin_only" ON public.langgraph_workflows;

-- Recreate hardened SECURITY DEFINER functions
CREATE OR REPLACE FUNCTION public.is_admin_secure()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_medical_provider_secure()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin', 'physician', 'nurse', 'pa_admin')
  );
$$;

-- Fix other SECURITY DEFINER functions that lack search_path
CREATE OR REPLACE FUNCTION public.is_admin_or_super_user()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  );
$$;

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