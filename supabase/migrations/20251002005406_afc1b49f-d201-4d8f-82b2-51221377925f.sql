-- SECURITY FIX: Issues 3, 5, 6, 7 (skipping issue 4 due to trigger protection)

-- Issue 3: Add missing 'medical_provider' to user_role enum
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'medical_provider' AND enumtypid = 'user_role'::regtype) THEN
    ALTER TYPE user_role ADD VALUE 'medical_provider';
  END IF;
END $$;

-- Issue 5: Consolidate RLS policies on profiles table
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admin full profile access" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Medical team can view with consent" ON public.profiles;

CREATE POLICY "profiles_select_own_or_consented"
ON public.profiles FOR SELECT
USING (
  auth.uid() = id OR
  is_admin_or_super_user() OR
  EXISTS (
    SELECT 1 FROM public.patient_consents pc
    WHERE pc.patient_id = profiles.id
    AND pc.granted_to_user_id = auth.uid()
    AND pc.status = 'active'
    AND (pc.valid_until IS NULL OR pc.valid_until > now())
  )
);

CREATE POLICY "profiles_update_own_or_admin"
ON public.profiles FOR UPDATE
USING (auth.uid() = id OR is_admin_or_super_user())
WITH CHECK (auth.uid() = id OR is_admin_or_super_user());

CREATE POLICY "profiles_insert_own"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_delete_admin_only"
ON public.profiles FOR DELETE
USING (is_admin_or_super_user());

-- Issue 6: Consolidate RLS policies on user_roles table
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can manage all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can insert roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can update roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can delete roles" ON public.user_roles;

CREATE POLICY "user_roles_select_own_or_admin"
ON public.user_roles FOR SELECT
USING (auth.uid() = user_id OR is_admin_or_super_user());

CREATE POLICY "user_roles_insert_admin_only"
ON public.user_roles FOR INSERT
WITH CHECK (is_admin_or_super_user());

CREATE POLICY "user_roles_update_admin_only"
ON public.user_roles FOR UPDATE
USING (is_admin_or_super_user())
WITH CHECK (is_admin_or_super_user());

CREATE POLICY "user_roles_delete_admin_only"
ON public.user_roles FOR DELETE
USING (is_admin_or_super_user());

-- Issue 7: Enhanced audit logging
CREATE TABLE IF NOT EXISTS public.security_audit_enhanced (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  ip_address inet,
  user_agent text,
  details jsonb DEFAULT '{}'::jsonb,
  severity text CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.security_audit_enhanced ENABLE ROW LEVEL SECURITY;

CREATE POLICY "security_audit_admin_only"
ON public.security_audit_enhanced FOR SELECT
USING (is_admin_or_super_user());

CREATE INDEX IF NOT EXISTS idx_security_audit_user_id ON public.security_audit_enhanced(user_id);
CREATE INDEX IF NOT EXISTS idx_security_audit_created_at ON public.security_audit_enhanced(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_audit_severity ON public.security_audit_enhanced(severity);