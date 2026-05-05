-- PERMANENT SECURITY PREVENTION SYSTEM (Part 2)
-- Create supporting database functions for the monitoring system

-- Function to get all public tables
CREATE OR REPLACE FUNCTION public.get_all_public_tables()
RETURNS TABLE(table_name TEXT)
LANGUAGE sql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT t.table_name::TEXT
  FROM information_schema.tables t
  WHERE t.table_schema = 'public'
    AND t.table_type = 'BASE TABLE'
    AND t.table_name NOT IN ('migrations', 'schema_migrations');
$$;

-- Function to check RLS status of a table
CREATE OR REPLACE FUNCTION public.check_rls_status(table_name TEXT)
RETURNS TABLE(rls_enabled BOOLEAN)
LANGUAGE sql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT c.relrowsecurity as rls_enabled
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE c.relname = table_name
    AND n.nspname = 'public';
$$;

-- Function to get tables without RLS
CREATE OR REPLACE FUNCTION public.get_tables_without_rls()
RETURNS TABLE(table_name TEXT)
LANGUAGE sql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT t.table_name::TEXT
  FROM information_schema.tables t
  LEFT JOIN pg_class c ON c.relname = t.table_name
  LEFT JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE t.table_schema = 'public'
    AND t.table_type = 'BASE TABLE'
    AND t.table_name NOT IN ('migrations', 'schema_migrations')
    AND n.nspname = 'public'
    AND (c.relrowsecurity IS FALSE OR c.relrowsecurity IS NULL);
$$;

-- Function to enable RLS on a specific table
CREATE OR REPLACE FUNCTION public.enable_rls_on_table(table_name TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
BEGIN
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
END;
$$;

-- Function to apply basic security policy to a table
CREATE OR REPLACE FUNCTION public.apply_basic_security_policy(table_name TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
BEGIN
  -- Drop any existing permissive policies first
  EXECUTE format('DROP POLICY IF EXISTS "Enable read access for all users" ON public.%I', table_name);
  EXECUTE format('DROP POLICY IF EXISTS "Public access" ON public.%I', table_name);
  
  -- Apply basic authenticated user policy
  EXECUTE format('CREATE POLICY "Auth required access" ON public.%I FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)', table_name);
EXCEPTION
  WHEN OTHERS THEN
    -- If user_id column doesn't exist, apply admin-only policy
    EXECUTE format('CREATE POLICY "Admin only access" ON public.%I FOR ALL TO authenticated USING (public.is_admin_or_super_user()) WITH CHECK (public.is_admin_or_super_user())', table_name);
END;
$$;

-- Function to get table policies
CREATE OR REPLACE FUNCTION public.get_table_policies(table_name TEXT)
RETURNS TABLE(policy_name TEXT, policy_type TEXT)
LANGUAGE sql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT pol.polname::TEXT as policy_name, 
         pol.polcmd::TEXT as policy_type
  FROM pg_policy pol
  JOIN pg_class c ON c.oid = pol.polrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE c.relname = table_name
    AND n.nspname = 'public';
$$;

-- Create security scan results table for monitoring
CREATE TABLE IF NOT EXISTS public.security_scan_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_data JSONB NOT NULL,
  violations JSONB NOT NULL DEFAULT '[]'::jsonb,
  user_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on security scan results
ALTER TABLE public.security_scan_results ENABLE ROW LEVEL SECURITY;

-- Create policy for security scan results (admin only)
CREATE POLICY "Admin access to security scan results" ON public.security_scan_results
  FOR ALL TO authenticated
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());

-- Log the completion of the prevention system
INSERT INTO public.security_audit_log (
  user_id, action, resource_type, resource_id, details
) VALUES (
  COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'),
  'SECURITY_PREVENTION_SYSTEM_COMPLETED',
  'database_security',
  'monitoring_system',
  jsonb_build_object(
    'system_components', ARRAY[
      'Security monitoring edge function',
      'Auto-secure tables edge function', 
      'Security monitor UI component',
      'Database helper functions',
      'Scan results storage'
    ],
    'recurring_issue_addressed', '395+ table public access vulnerability',
    'prevention_measures', ARRAY[
      'Automated security scanning',
      'One-click security fixes',
      'Real-time monitoring dashboard',
      'Alert system for violations'
    ],
    'status', 'FULLY_DEPLOYED',
    'timestamp', now()
  )
);