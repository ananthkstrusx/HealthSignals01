-- SECURITY FIX: Resolve function search_path warnings
-- Fix functions that need explicit search_path settings

-- Fix is_medical_professional function
CREATE OR REPLACE FUNCTION public.is_medical_professional()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() 
    AND ur.role IN ('physician', 'nurse', 'pa_admin', 'super_user', 'org_admin')
  );
$$;

-- Fix can_access_patient_data function  
CREATE OR REPLACE FUNCTION public.can_access_patient_data(patient_user_id UUID)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
BEGIN
  -- Own data access
  IF auth.uid() = patient_user_id THEN
    RETURN true;
  END IF;
  
  -- Admin access
  IF public.is_admin_or_super_user() THEN
    RETURN true;
  END IF;
  
  -- Medical professional with patient assignment or same organization
  IF public.is_medical_professional() THEN
    RETURN EXISTS (
      SELECT 1 FROM public.medical_team_patient_assignments mpa
      WHERE mpa.medical_team_member_id = auth.uid()
      AND mpa.patient_id = patient_user_id
      AND mpa.status = 'active'
    ) OR EXISTS (
      -- Same organization access
      SELECT 1 FROM public.profiles p1, public.profiles p2
      WHERE p1.id = auth.uid() 
      AND p2.id = patient_user_id
      AND p1.organization_id = p2.organization_id
      AND p1.organization_id IS NOT NULL
    );
  END IF;
  
  RETURN false;
END;
$$;