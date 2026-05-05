-- SECURITY FIX: Secure profiles table with strict RLS policies (Fixed)
-- Remove all existing policies and create secure, non-overlapping policies

-- Drop all existing policies on profiles table
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow profile creation" ON public.profiles;
DROP POLICY IF EXISTS "Only admins can change user roles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile (non-role fields)" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "simple_profiles_select" ON public.profiles;
DROP POLICY IF EXISTS "simple_profiles_update" ON public.profiles;

-- Create secure helper functions for profile access
CREATE OR REPLACE FUNCTION public.is_medical_staff_with_patient_access(patient_id UUID)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
BEGIN
  -- Check if current user is medical staff with access to this patient
  RETURN EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() 
    AND p.role IN ('physician', 'nurse', 'pa_admin')
    AND (
      -- Same organization access
      p.organization_id = (
        SELECT organization_id FROM public.profiles WHERE id = patient_id
      )
      OR
      -- Direct patient assignment (if such table exists)
      EXISTS (
        SELECT 1 FROM public.medical_team_patient_assignments mpa
        WHERE mpa.medical_team_member_id = auth.uid()
        AND mpa.patient_id = patient_id
        AND mpa.status = 'active'
      )
    )
  );
END;
$$;

-- 1. SELECT Policy: Users can only view their own profile OR authorized staff
CREATE POLICY "Secure profile view access"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  -- Own profile
  id = auth.uid()
  OR
  -- Admin access
  public.is_admin_or_super_user()
  OR
  -- Medical staff with patient access
  public.is_medical_staff_with_patient_access(id)
);

-- 2. INSERT Policy: Only allow profile creation for the authenticated user
CREATE POLICY "Secure profile creation"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

-- 3. UPDATE Policy: Field-level restrictions based on user type
CREATE POLICY "Secure profile updates"
ON public.profiles
FOR UPDATE
TO authenticated
USING (
  -- Own profile
  id = auth.uid()
  OR
  -- Admin full access
  public.is_admin_or_super_user()
  OR
  -- Medical staff with patient access (limited fields)
  public.is_medical_staff_with_patient_access(id)
)
WITH CHECK (
  -- Own profile: can't change critical fields
  (id = auth.uid() AND 
   role = (SELECT role FROM public.profiles WHERE id = auth.uid()) AND
   medical_id = (SELECT medical_id FROM public.profiles WHERE id = auth.uid()))
  OR
  -- Admin: full access
  public.is_admin_or_super_user()
  OR
  -- Medical staff: only clinical/medical fields
  (public.is_medical_staff_with_patient_access(id) AND
   first_name = (SELECT first_name FROM public.profiles WHERE id = profiles.id) AND
   last_name = (SELECT last_name FROM public.profiles WHERE id = profiles.id) AND
   contact_email = (SELECT contact_email FROM public.profiles WHERE id = profiles.id) AND
   role = (SELECT role FROM public.profiles WHERE id = profiles.id))
);

-- 4. DELETE Policy: Only admins can delete profiles
CREATE POLICY "Secure profile deletion"
ON public.profiles
FOR DELETE
TO authenticated
USING (public.is_admin_or_super_user());

-- Create audit logging for profile modifications only
CREATE OR REPLACE FUNCTION public.log_profile_modification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
BEGIN
  -- Log profile modifications for audit trail
  INSERT INTO public.security_audit_log (
    user_id,
    action,
    resource_type,
    resource_id,
    details
  ) VALUES (
    auth.uid(),
    TG_OP,
    'profile_modification',
    COALESCE(NEW.id, OLD.id)::text,
    jsonb_build_object(
      'target_profile', COALESCE(NEW.id, OLD.id),
      'operation', TG_OP,
      'timestamp', now(),
      'is_self_modification', auth.uid() = COALESCE(NEW.id, OLD.id),
      'is_admin', public.is_admin_or_super_user()
    )
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Add audit trigger for modifications only
CREATE TRIGGER profile_modification_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.log_profile_modification();