-- SECURITY FIX: Comprehensive medical data protection
-- Secure all sensitive medical tables with proper RLS policies

-- First, create enhanced medical access control functions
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
  
  -- Medical professional with patient assignment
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

-- Update ai_biomarker_readings policies
DROP POLICY IF EXISTS "Medical team can delete any reading" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Medical team can insert readings for any patient" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Medical team can update/delete any reading" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Medical team can view all readings" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Patients can CRUD their own neuropsychiatric readings" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Users can insert their own readings" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Users can update their own readings" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Users can view their own readings" ON public.ai_biomarker_readings;

-- Secure policies for ai_biomarker_readings
CREATE POLICY "Secure biomarker data access"
ON public.ai_biomarker_readings
FOR SELECT TO authenticated
USING (public.can_access_patient_data(user_id));

CREATE POLICY "Secure biomarker data insert"
ON public.ai_biomarker_readings
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id OR 
  public.is_medical_professional()
);

CREATE POLICY "Secure biomarker data update"
ON public.ai_biomarker_readings
FOR UPDATE TO authenticated
USING (public.can_access_patient_data(user_id))
WITH CHECK (public.can_access_patient_data(user_id));

CREATE POLICY "Secure biomarker data delete"
ON public.ai_biomarker_readings
FOR DELETE TO authenticated
USING (
  auth.uid() = user_id OR 
  public.is_admin_or_super_user()
);