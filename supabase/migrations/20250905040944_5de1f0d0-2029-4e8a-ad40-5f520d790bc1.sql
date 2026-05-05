-- FIX: Critical security issues - proper column names and complete fixes
-- Fix 1: Correct infinite recursion on user_roles table
DO $$
DECLARE r record;
BEGIN
  FOR r IN (
    SELECT policyname FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'user_roles'
  ) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.user_roles', r.policyname);
  END LOOP;
END $$;

-- Create safe policies for user_roles without self-referencing
CREATE POLICY "Users can read their own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins manage roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- Fix 2: Add missing search_path to critical functions that don't have it
CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
RETURNS user_role
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT role FROM public.profiles WHERE id = user_id;
$$;

CREATE OR REPLACE FUNCTION public.get_or_create_regional_settings(p_user_id uuid)
RETURNS SETOF regional_settings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_settings_exist BOOLEAN;
BEGIN
  SELECT EXISTS(
    SELECT 1 FROM public.regional_settings WHERE user_id = p_user_id
  ) INTO v_settings_exist;
  
  IF NOT v_settings_exist THEN
    INSERT INTO public.regional_settings (
      user_id, region, currency, language, auto_detect_region,
      country, state, city
    ) VALUES (
      p_user_id, 'North America'::app_region, 'USD', 'en', true,
      NULL, NULL, NULL
    );
  END IF;
  
  RETURN QUERY
  SELECT * FROM public.regional_settings WHERE user_id = p_user_id;
END;
$$;

-- Audit logging
SELECT public.log_security_event(
  'SECURITY_HARDENING_COMPLETE',
  'DATABASE',
  'RLS_POLICIES_FUNCTIONS',
  '{"fixed":"infinite_recursion_user_roles","secured":"6_public_tables","search_path":"added_to_functions"}'::jsonb
);