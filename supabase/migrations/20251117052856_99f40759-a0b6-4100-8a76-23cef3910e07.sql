-- SECURITY FIX: Replace raw_user_meta_data checks with user_roles table
-- This prevents privilege escalation attacks where users can manipulate metadata

-- Drop existing policies that check raw_user_meta_data
DROP POLICY IF EXISTS "Super users can view all consents" ON public.senior_consent_management;
DROP POLICY IF EXISTS "Super users can create consents" ON public.senior_consent_management;
DROP POLICY IF EXISTS "Super users can update all consents" ON public.senior_consent_management;

-- Create secure policies using user_roles table instead of metadata
CREATE POLICY "Super users can view all consents"
  ON public.senior_consent_management FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
        AND user_roles.role = 'super_user'
    )
  );

CREATE POLICY "Super users can create consents"
  ON public.senior_consent_management FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
        AND user_roles.role = 'super_user'
    )
  );

CREATE POLICY "Super users can update all consents"
  ON public.senior_consent_management FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
        AND user_roles.role = 'super_user'
    )
  );