-- Phase 1: Fix critical RLS vulnerabilities and infinite recursion

-- First, fix the infinite recursion in user_roles by dropping problematic policies
DROP POLICY IF EXISTS "Users can manage their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view their roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admin users can manage all roles" ON public.user_roles;

-- Create secure user_roles policies without recursion
CREATE POLICY "Users can view their own roles" ON public.user_roles
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can view all roles" ON public.user_roles  
FOR SELECT USING (public.is_admin_secure());

CREATE POLICY "Admins can manage all roles" ON public.user_roles
FOR ALL USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- Fix billing_prep table - remove overly permissive policies
DROP POLICY IF EXISTS "System can manage billing prep" ON public.billing_prep;

CREATE POLICY "Users can view their own billing prep" ON public.billing_prep
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all billing prep" ON public.billing_prep
FOR ALL USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- Fix care_plans table - remove overly permissive policies  
DROP POLICY IF EXISTS "System can manage care plans" ON public.care_plans;

CREATE POLICY "Patients can view their own care plans" ON public.care_plans
FOR SELECT USING (patient_id = auth.uid());

CREATE POLICY "Medical staff can view care plans in their org" ON public.care_plans
FOR SELECT USING (public.is_medical_provider_secure());

CREATE POLICY "Admins can manage all care plans" ON public.care_plans
FOR ALL USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- Fix device_provisions table - remove overly permissive policies
DROP POLICY IF EXISTS "System can manage device provisions" ON public.device_provisions;

CREATE POLICY "Users can view their own device provisions" ON public.device_provisions
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all device provisions" ON public.device_provisions
FOR ALL USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- Fix langgraph_workflows table - remove overly permissive policies
DROP POLICY IF EXISTS "System can manage workflows" ON public.langgraph_workflows;

CREATE POLICY "Users can view their own workflows" ON public.langgraph_workflows
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can create their own workflows" ON public.langgraph_workflows
FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own workflows" ON public.langgraph_workflows
FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all workflows" ON public.langgraph_workflows
FOR ALL USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- Phase 2: Harden SECURITY DEFINER functions with proper search_path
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

CREATE OR REPLACE FUNCTION public.validate_medical_access(p_user_id uuid, p_patient_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  user_role_val user_role;
  user_org_id uuid;
  patient_org_id uuid;
BEGIN
  -- Get user's role and organization
  SELECT role, organization_id INTO user_role_val, user_org_id
  FROM public.profiles 
  WHERE id = p_user_id;
  
  -- Get patient's organization
  SELECT organization_id INTO patient_org_id
  FROM public.profiles
  WHERE id = p_patient_id;
  
  -- Allow access if:
  -- 1. User is super_user or org_admin
  -- 2. User is medical staff in same organization
  -- 3. User is accessing their own data
  RETURN (
    user_role_val IN ('super_user', 'org_admin') OR
    (user_role_val IN ('physician', 'nurse', 'pa_admin') AND user_org_id = patient_org_id) OR
    p_user_id = p_patient_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_user_role_secure(p_user_id uuid)
RETURNS user_role
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT role FROM public.profiles WHERE id = p_user_id;
$$;