-- CRITICAL SECURITY FIX: Drop existing policies and recreate with proper restrictions
-- Fix 1: Restrict permissions table access (CRITICAL - was publicly readable)
DROP POLICY IF EXISTS "Admin only access to permissions" ON public.permissions;
DROP POLICY IF EXISTS "Public read access" ON public.permissions;
CREATE POLICY "Admin only access to permissions"
ON public.permissions
FOR ALL
TO authenticated
USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- Fix 2: Restrict language_mappings access (was publicly readable)
DROP POLICY IF EXISTS "Authenticated users can read language mappings" ON public.language_mappings;
DROP POLICY IF EXISTS "Language mappings are publicly readable" ON public.language_mappings;
CREATE POLICY "Authenticated users can read language mappings"
ON public.language_mappings
FOR SELECT
TO authenticated
USING (true);

-- Fix 3: Restrict forecura_multimodal_questions access (was publicly readable)
DROP POLICY IF EXISTS "Medical providers can read assessment questions" ON public.forecura_multimodal_questions;
DROP POLICY IF EXISTS "Questions are publicly readable" ON public.forecura_multimodal_questions;
CREATE POLICY "Medical providers can read assessment questions"
ON public.forecura_multimodal_questions
FOR SELECT
TO authenticated
USING (public.is_medical_provider_secure());

-- Fix 4: Restrict pulmonary_reference_ranges access (was publicly readable)
DROP POLICY IF EXISTS "Medical providers can read reference ranges" ON public.pulmonary_reference_ranges;
DROP POLICY IF EXISTS "Public read access" ON public.pulmonary_reference_ranges;
CREATE POLICY "Medical providers can read reference ranges"
ON public.pulmonary_reference_ranges
FOR SELECT
TO authenticated
USING (public.is_medical_provider_secure());

-- Fix 5: Restrict sla_definitions access (was publicly readable)
DROP POLICY IF EXISTS "Admin only access to SLA definitions" ON public.sla_definitions;
DROP POLICY IF EXISTS "SLA definitions are publicly readable" ON public.sla_definitions;
CREATE POLICY "Admin only access to SLA definitions"
ON public.sla_definitions
FOR ALL
TO authenticated
USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- Fix 6: Restrict synergetics_agents access (was publicly readable)
DROP POLICY IF EXISTS "Medical providers can read agent configurations" ON public.synergetics_agents;
DROP POLICY IF EXISTS "Agents are publicly readable" ON public.synergetics_agents;
CREATE POLICY "Medical providers can read agent configurations"
ON public.synergetics_agents
FOR SELECT
TO authenticated
USING (public.is_medical_provider_secure());

-- Security audit logging for this fix
PERFORM public.log_security_event(
  'CRITICAL_SECURITY_FIX_APPLIED',
  'RLS_POLICIES',
  'PUBLIC_ACCESS_RESTRICTED',
  '{"fixed_tables": ["permissions", "language_mappings", "forecura_multimodal_questions", "pulmonary_reference_ranges", "sla_definitions", "synergetics_agents"]}'::jsonb
);