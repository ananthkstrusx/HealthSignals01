-- Final cleanup of remaining overly permissive policies  
DROP POLICY IF EXISTS "Anyone can view multimodal questions" ON public.forecura_multimodal_questions;
DROP POLICY IF EXISTS "Anyone can view permissions" ON public.permissions;
DROP POLICY IF EXISTS "Authenticated users can view permissions" ON public.permissions;  
DROP POLICY IF EXISTS "Users can view SLA definitions" ON public.sla_definitions;

-- Create secure medical provider access for questions
CREATE POLICY "Medical providers can view multimodal questions"
ON public.forecura_multimodal_questions
FOR SELECT 
TO authenticated
USING (is_medical_provider_secure());

-- Log completion of security remediation
SELECT public.log_security_event(
  'rls_policy_hardening_complete',
  'table_security',
  'multiple_tables', 
  '{"action": "completed_public_access_removal", "tables_secured": ["language_mappings", "forecura_multimodal_questions", "permissions", "pulmonary_reference_ranges", "sla_definitions"]}'::jsonb
);