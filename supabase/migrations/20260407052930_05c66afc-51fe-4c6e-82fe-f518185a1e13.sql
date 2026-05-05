
-- FIX 1: Restrict organizations SELECT to own org + admins, and create safe view hiding access_code

-- Drop the overly permissive SELECT policy
DROP POLICY IF EXISTS "Authenticated users can view organizations" ON public.organizations;

-- New SELECT: users see their own org; admins see all
CREATE POLICY "Users view own organization or admins view all"
ON public.organizations FOR SELECT TO authenticated
USING (
  public.is_elevated_admin()
  OR id IN (
    SELECT organization_id FROM public.profiles
    WHERE id = auth.uid() AND organization_id IS NOT NULL
  )
);

-- Create a safe view that excludes access_code for non-admins
CREATE OR REPLACE VIEW public.organizations_safe
WITH (security_invoker = on)
AS
SELECT
  id,
  name,
  code,
  CASE WHEN public.is_elevated_admin() THEN access_code ELSE NULL END AS access_code,
  created_at,
  updated_at,
  industry,
  country_name
FROM public.organizations;

-- FIX 2: can_access_patient_data now requires consent for medical staff
-- Admins still bypass for system oversight; patient always sees own data
CREATE OR REPLACE FUNCTION public.can_access_patient_data(patient_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    -- Patient can always access own data
    auth.uid() = patient_user_id
    -- Admins retain full access for oversight
    OR public.is_elevated_admin()
    -- Medical professionals need active, non-expired consent from the patient
    OR (
      public.is_medical_professional()
      AND EXISTS (
        SELECT 1 FROM public.patient_medical_team_consents
        WHERE patient_id = patient_user_id
          AND medical_team_member_id = auth.uid()
          AND consent_granted = true
          AND (expires_at IS NULL OR expires_at > now())
      )
    )
$$;
