-- CRITICAL SECURITY FIX: Restrict public access to sensitive system data
-- Fix 1: Restrict permissions table access (CRITICAL)
DROP POLICY IF EXISTS "Public read access" ON public.permissions;
CREATE POLICY "Admin only access to permissions"
ON public.permissions
FOR ALL
TO authenticated
USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- Fix 2: Restrict language_mappings access
DROP POLICY IF EXISTS "Language mappings are publicly readable" ON public.language_mappings;
CREATE POLICY "Authenticated users can read language mappings"
ON public.language_mappings
FOR SELECT
TO authenticated
USING (true);

-- Fix 3: Restrict forecura_multimodal_questions access
DROP POLICY IF EXISTS "Questions are publicly readable" ON public.forecura_multimodal_questions;
CREATE POLICY "Medical providers can read assessment questions"
ON public.forecura_multimodal_questions
FOR SELECT
TO authenticated
USING (public.is_medical_provider_secure());

-- Fix 4: Restrict pulmonary_reference_ranges access
DROP POLICY IF EXISTS "Public read access" ON public.pulmonary_reference_ranges;
CREATE POLICY "Medical providers can read reference ranges"
ON public.pulmonary_reference_ranges
FOR SELECT
TO authenticated
USING (public.is_medical_provider_secure());

-- Fix 5: Restrict sla_definitions access
DROP POLICY IF EXISTS "SLA definitions are publicly readable" ON public.sla_definitions;
CREATE POLICY "Admin only access to SLA definitions"
ON public.sla_definitions
FOR ALL
TO authenticated
USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- Fix 6: Restrict synergetics_agents access
DROP POLICY IF EXISTS "Agents are publicly readable" ON public.synergetics_agents;
CREATE POLICY "Medical providers can read agent configurations"
ON public.synergetics_agents
FOR SELECT
TO authenticated
USING (public.is_medical_provider_secure());

-- Fix 7: Add function search path to secure functions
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

-- Security audit logging
INSERT INTO public.security_audit_log (
  user_id, action, resource_type, resource_id, details
) VALUES (
  auth.uid(), 'SECURITY_HARDENING', 'SYSTEM', 'RLS_POLICIES', 
  '{"fixed_tables": ["permissions", "language_mappings", "forecura_multimodal_questions", "pulmonary_reference_ranges", "sla_definitions", "synergetics_agents"]}'::jsonb
);