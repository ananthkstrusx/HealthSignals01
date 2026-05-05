-- Drop and recreate is_medical_staff_secure to query user_roles instead of profiles.role
DROP FUNCTION IF EXISTS public.is_medical_staff_secure(uuid) CASCADE;
CREATE OR REPLACE FUNCTION public.is_medical_staff_secure(p_user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = p_user_id
    AND role IN ('physician', 'nurse', 'pa_admin', 'medical_provider')
  );
$$;

-- Drop and recreate is_medical_provider_secure
DROP FUNCTION IF EXISTS public.is_medical_provider_secure(uuid) CASCADE;
CREATE OR REPLACE FUNCTION public.is_medical_provider_secure(p_user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = p_user_id
    AND role IN ('physician', 'nurse', 'pa_admin', 'medical_provider')
  );
$$;