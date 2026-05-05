-- Clean up overlapping RLS policies on profiles table
-- Drop all existing policies
DROP POLICY IF EXISTS "Admins can manage organization members" ON public.profiles;
DROP POLICY IF EXISTS "Secure profile creation" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can only insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile (restricted)" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile and admins can view all" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "profiles_delete_admin_only" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_consolidated" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_consolidated" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_medical_consent" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_own_or_consented" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_consolidated" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;

-- Create clean, consolidated policies
-- SELECT: Users can view their own profile, admins can view all, medical professionals can view consented profiles
CREATE POLICY "profiles_select_policy" ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id 
    OR is_admin_or_super_user() 
    OR (
      is_medical_professional() 
      AND EXISTS (
        SELECT 1 FROM patient_consents pc
        WHERE pc.patient_id = profiles.id
          AND pc.granted_to_user_id = auth.uid()
          AND pc.status = 'active'
          AND (pc.valid_until IS NULL OR pc.valid_until > now())
      )
    )
  );

-- INSERT: Users can only insert their own profile
CREATE POLICY "profiles_insert_policy" ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- UPDATE: Users can update their own profile, admins can update any
CREATE POLICY "profiles_update_policy" ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id OR is_admin_or_super_user())
  WITH CHECK (auth.uid() = id OR is_admin_or_super_user());

-- DELETE: Only admins can delete profiles
CREATE POLICY "profiles_delete_policy" ON public.profiles
  FOR DELETE
  TO authenticated
  USING (is_admin_or_super_user());