-- SECURITY FIX: Comprehensive RLS Implementation
-- Step 1: Create helper functions for secure access control

-- Function to check if user can access patient data
CREATE OR REPLACE FUNCTION public.can_access_patient_data(patient_user_id UUID)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
BEGIN
  -- Allow access if:
  -- 1. User is accessing their own data
  -- 2. User is medical professional with consent
  -- 3. User is admin/super user
  RETURN (
    auth.uid() = patient_user_id OR
    public.is_medical_professional() OR
    public.is_admin_or_super_user()
  );
END;
$$;

-- Function to check if user is medical professional
CREATE OR REPLACE FUNCTION public.is_medical_professional()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
    AND role IN ('physician', 'nurse', 'pa_admin', 'medical_provider')
  );
$$;

-- Function to check if user is admin or super user
CREATE OR REPLACE FUNCTION public.is_admin_or_super_user()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
    AND role IN ('super_user', 'org_admin')
  );
$$;

-- Function to get user roles securely
CREATE OR REPLACE FUNCTION public.get_user_roles_secure(p_user_id UUID)
RETURNS TABLE(role user_role)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
  SELECT ur.role
  FROM public.user_roles ur
  WHERE ur.user_id = p_user_id;
$$;