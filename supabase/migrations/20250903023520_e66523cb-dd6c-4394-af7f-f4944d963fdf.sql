-- CRITICAL SECURITY FIX: Comprehensive database security hardening
-- Part 2: Fix table column references and enable RLS on sensitive tables

-- Fix user_roles RLS recursion by dropping problematic policies
DROP POLICY IF EXISTS "Users can view their roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can manage their roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can manage all roles" ON public.user_roles;

-- Create secure policies for user_roles using database functions
CREATE POLICY "Users can view their own roles" ON public.user_roles
  FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Only admins can insert roles" ON public.user_roles
  FOR INSERT
  WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY "Only admins can update roles" ON public.user_roles
  FOR UPDATE
  USING (public.is_admin_or_super_user());

CREATE POLICY "Only admins can delete roles" ON public.user_roles
  FOR DELETE
  USING (public.is_admin_or_super_user());

-- Enable RLS on critical tables that store sensitive patient data
ALTER TABLE public.billing_prep ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.care_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_provisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.langgraph_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.synergetics_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sla_definitions ENABLE ROW LEVEL SECURITY;

-- Create secure policies for sensitive tables using correct column names
CREATE POLICY "Users can view their own billing prep" ON public.billing_prep
  FOR SELECT
  USING (patient_id = auth.uid() OR public.is_admin_or_super_user());

CREATE POLICY "Medical staff can manage billing prep" ON public.billing_prep
  FOR ALL
  USING (public.is_medical_provider_secure() OR public.is_admin_or_super_user())
  WITH CHECK (public.is_medical_provider_secure() OR public.is_admin_or_super_user());

CREATE POLICY "Users can view their own care plans" ON public.care_plans
  FOR SELECT
  USING (patient_id = auth.uid() OR public.is_medical_provider_secure() OR public.is_admin_or_super_user());

CREATE POLICY "Medical staff can manage care plans" ON public.care_plans
  FOR ALL
  USING (public.is_medical_provider_secure() OR public.is_admin_or_super_user())
  WITH CHECK (public.is_medical_provider_secure() OR public.is_admin_or_super_user());

CREATE POLICY "Users can view their own device provisions" ON public.device_provisions
  FOR SELECT
  USING (patient_id = auth.uid() OR public.is_admin_or_super_user());

CREATE POLICY "Admins can manage device provisions" ON public.device_provisions
  FOR ALL
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY "Admin access only for workflows" ON public.langgraph_workflows
  FOR ALL
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY "Admin access only for synergetics agents" ON public.synergetics_agents
  FOR ALL
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY "Admin access only for SLA definitions" ON public.sla_definitions
  FOR ALL
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());