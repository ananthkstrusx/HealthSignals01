-- SECURITY FIX: Remove overly permissive public access to language_mappings
DROP POLICY IF EXISTS "Allow public read access to language mappings" ON public.language_mappings;

-- Log this security fix
SELECT public.log_security_event(
  'rls_policy_hardening',
  'table_security', 
  'language_mappings',
  '{"action": "removed_public_access", "table": "language_mappings"}'::jsonb
);