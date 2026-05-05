
-- ============================================================================
-- SECURITY FIX: Complete remaining senior care table migrations
-- ============================================================================
-- Fix foreign keys for senior_family_approvals and senior_consent_management
-- to reference profiles instead of auth.users

-- 1. Drop existing foreign key constraints referencing auth.users
ALTER TABLE IF EXISTS public.senior_family_approvals
  DROP CONSTRAINT IF EXISTS senior_family_approvals_senior_id_fkey CASCADE,
  DROP CONSTRAINT IF EXISTS senior_family_approvals_requested_by_fkey CASCADE;

ALTER TABLE IF EXISTS public.senior_consent_management
  DROP CONSTRAINT IF EXISTS senior_consent_management_senior_id_fkey CASCADE,
  DROP CONSTRAINT IF EXISTS senior_consent_management_caregiver_id_fkey CASCADE;

-- 2. Add new foreign key constraints referencing public.profiles
ALTER TABLE IF EXISTS public.senior_family_approvals
  ADD CONSTRAINT senior_family_approvals_senior_id_fkey
    FOREIGN KEY (senior_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD CONSTRAINT senior_family_approvals_requested_by_fkey
    FOREIGN KEY (requested_by) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE IF EXISTS public.senior_consent_management
  ADD CONSTRAINT senior_consent_management_senior_id_fkey
    FOREIGN KEY (senior_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD CONSTRAINT senior_consent_management_caregiver_id_fkey
    FOREIGN KEY (caregiver_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- 3. Update the RLS policy to use has_role() function instead of profiles.role
DROP POLICY IF EXISTS "Users can view active seniors" ON public.senior_consent_management;

CREATE POLICY "Users can view active seniors"
ON public.senior_consent_management
FOR SELECT
TO authenticated
USING (
  auth.uid() = caregiver_id 
  OR auth.uid() = senior_id 
  OR auth.uid() = assigned_doctor_id
  OR public.has_role(auth.uid(), 'super_user')
  OR public.has_role(auth.uid(), 'org_admin')
);

-- 4. Fix functions missing search_path (security best practice)
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.email,
    NOW(),
    NOW()
  );
  RETURN NEW;
EXCEPTION
  WHEN others THEN
    RAISE LOG 'Error in handle_new_user: %', SQLERRM;
    RETURN NEW;
END;
$$;
