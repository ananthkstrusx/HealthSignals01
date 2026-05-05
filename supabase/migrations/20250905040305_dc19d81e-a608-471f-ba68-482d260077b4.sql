-- FIX: Resolve infinite recursion and harden RLS on user_roles
DO $$
BEGIN
  -- Enable RLS on user_roles
  EXECUTE 'ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY';
EXCEPTION WHEN others THEN
  -- ignore if already enabled or table missing
  NULL;
END $$;

-- Drop ALL existing policies on user_roles to remove recursive definitions
DO $$
DECLARE r record;
BEGIN
  FOR r IN (
    SELECT polname FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'user_roles'
  ) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.user_roles', r.polname);
  END LOOP;
END $$;

-- Minimal, safe policies without self-referencing queries
-- Users can read only their own roles
CREATE POLICY "Users can read their own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Admins can manage everything (select/insert/update/delete)
CREATE POLICY "Admins manage roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- Audit the change
SELECT public.log_security_event(
  'RLS_POLICY_FIX',
  'user_roles',
  NULL,
  '{"reason":"removed recursive policies; added least-privilege policies"}'::jsonb
);