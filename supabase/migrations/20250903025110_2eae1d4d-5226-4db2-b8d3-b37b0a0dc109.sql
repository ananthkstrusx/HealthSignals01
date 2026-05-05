-- Phase 1: Fix critical RLS vulnerabilities and infinite recursion

-- Drop ALL existing user_roles policies to start fresh
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can manage their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admin users can manage all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can manage all roles" ON public.user_roles;

-- Create secure user_roles policies without recursion
CREATE POLICY "secure_user_roles_select_own" ON public.user_roles
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "secure_user_roles_admin_all" ON public.user_roles
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  )
);

-- Fix overly permissive policies on critical tables
DROP POLICY IF EXISTS "System can manage billing prep" ON public.billing_prep;
DROP POLICY IF EXISTS "System can manage care plans" ON public.care_plans;
DROP POLICY IF EXISTS "System can manage device provisions" ON public.device_provisions;
DROP POLICY IF EXISTS "System can manage workflows" ON public.langgraph_workflows;

-- Create secure billing_prep policies
CREATE POLICY "secure_billing_prep_user_select" ON public.billing_prep
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "secure_billing_prep_admin_all" ON public.billing_prep
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  )
);

-- Create secure care_plans policies
CREATE POLICY "secure_care_plans_patient_select" ON public.care_plans
FOR SELECT USING (patient_id = auth.uid());

CREATE POLICY "secure_care_plans_admin_all" ON public.care_plans
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  )
);

-- Create secure device_provisions policies
CREATE POLICY "secure_device_provisions_user_select" ON public.device_provisions
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "secure_device_provisions_admin_all" ON public.device_provisions
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  )
);

-- Create secure langgraph_workflows policies
CREATE POLICY "secure_workflows_user_select" ON public.langgraph_workflows
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "secure_workflows_user_insert" ON public.langgraph_workflows
FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "secure_workflows_user_update" ON public.langgraph_workflows
FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "secure_workflows_admin_all" ON public.langgraph_workflows
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  )
);

-- Phase 2: Harden SECURITY DEFINER functions with proper search_path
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