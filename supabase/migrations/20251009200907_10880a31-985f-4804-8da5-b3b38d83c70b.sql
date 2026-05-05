-- 1) Relax detect_privilege_escalation to allow service-role/owner to grant roles safely
CREATE OR REPLACE FUNCTION public.detect_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    -- Bypass for privileged contexts (edge functions with service_role, migrations running as postgres/supabase_admin)
    IF current_user IN ('postgres', 'supabase_admin') OR (
      COALESCE(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role' = 'service_role'
    ) THEN
      RETURN NEW;
    END IF;

    -- Prevent non-admins from assigning admin roles
    IF NEW.role IN ('super_user', 'org_admin') THEN
      IF NOT public.is_admin_or_super_user() THEN
        INSERT INTO public.security_monitoring_events (
          event_type,
          severity,
          source_function,
          user_id,
          event_data
        ) VALUES (
          'privilege_escalation_attempt',
          'critical',
          'detect_privilege_escalation',
          auth.uid(),
          jsonb_build_object(
            'attempted_role', NEW.role,
            'target_user', COALESCE(NEW.user_id, NEW.id),
            'operation', TG_OP,
            'timestamp', now()
          )
        );
        RAISE EXCEPTION 'Access denied: insufficient permissions to grant admin roles';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- 2) Grant super_user for the specified emails (both user_roles and mirror to profiles.role for UI compatibility)
DO $$
DECLARE
  protected_emails text[] := ARRAY[
    'asubramanian@trustr.ai',
    'asubramanian@forecura.ai',
    'mmurphy@trustr.ai',
    'cfrank@forecura.ai'
  ];
  r record;
BEGIN
  FOR r IN
    SELECT au.id AS user_id, COALESCE(p.contact_email, au.email) AS email
    FROM auth.users au
    LEFT JOIN public.profiles p ON p.id = au.id
    WHERE au.email = ANY(protected_emails) OR p.contact_email = ANY(protected_emails)
  LOOP
    -- Ensure a profiles row exists
    INSERT INTO public.profiles (id)
    VALUES (r.user_id)
    ON CONFLICT (id) DO NOTHING;

    -- Grant role via user_roles
    INSERT INTO public.user_roles (user_id, role)
    VALUES (r.user_id, 'super_user')
    ON CONFLICT (user_id, role) DO NOTHING;

    -- Mirror to profiles.role for legacy checks
    UPDATE public.profiles
    SET role = 'super_user', updated_at = now()
    WHERE id = r.user_id;
  END LOOP;
END $$;

-- 3) Allow super_users to create organizations
DROP POLICY IF EXISTS "Super users can insert organizations" ON public.organizations;
CREATE POLICY "Super users can insert organizations"
ON public.organizations
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin_or_super_user());

-- 4) Allow super_users/org_admins to manage organization membership (update profiles)
DROP POLICY IF EXISTS "Admins can manage organization members" ON public.profiles;
CREATE POLICY "Admins can manage organization members"
ON public.profiles
FOR UPDATE
TO authenticated
USING (public.is_admin_or_super_user())
WITH CHECK (public.is_admin_or_super_user());
