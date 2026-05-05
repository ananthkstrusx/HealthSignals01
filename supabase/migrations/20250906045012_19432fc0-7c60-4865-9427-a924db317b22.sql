-- SECURITY FIX: Remove overly permissive public access policies and implement secure RLS

-- Fix language_mappings table - should only be readable by authenticated users
DROP POLICY IF EXISTS "Allow public read access to language mappings" ON public.language_mappings;

CREATE POLICY "Authenticated users can view language mappings" 
ON public.language_mappings 
FOR SELECT 
TO authenticated 
USING (true);

-- Fix forecura_multimodal_questions table - remove public access
DROP POLICY IF EXISTS "Anyone can view multimodal questions" ON public.forecura_multimodal_questions;

-- Keep existing medical provider and admin policies, they are appropriate

-- Fix permissions table - remove public access policies
DROP POLICY IF EXISTS "Anyone can view permissions" ON public.permissions;
DROP POLICY IF EXISTS "Authenticated users can view permissions" ON public.permissions;

-- Keep only admin access for permissions table
CREATE POLICY "Only authenticated admins can view permissions" 
ON public.permissions 
FOR SELECT 
TO authenticated 
USING (is_admin_or_super_user());

-- Fix pulmonary_reference_ranges table - remove public access
DROP POLICY IF EXISTS "Everyone can view pulmonary reference ranges" ON public.pulmonary_reference_ranges;

-- Keep medical provider policy, add authenticated user policy
CREATE POLICY "Authenticated users can view pulmonary reference ranges" 
ON public.pulmonary_reference_ranges 
FOR SELECT 
TO authenticated 
USING (true);

-- Fix sla_definitions table - remove public access
DROP POLICY IF EXISTS "Users can view SLA definitions" ON public.sla_definitions;

-- Keep admin-only access for SLA definitions as they contain sensitive business logic

-- synergetics_agents already has proper admin-only access

-- Log security remediation
SELECT public.log_security_event(
  'rls_policy_hardening',
  'table_security',
  'multiple_tables',
  '{"action": "removed_public_access", "tables": ["language_mappings", "forecura_multimodal_questions", "permissions", "pulmonary_reference_ranges", "sla_definitions"], "remediation": "implemented_authenticated_only_access"}'::jsonb
);