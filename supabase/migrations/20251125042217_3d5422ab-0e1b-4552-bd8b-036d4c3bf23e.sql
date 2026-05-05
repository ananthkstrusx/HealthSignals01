-- Update RLS policies to allow super users to create nudges for any enrolled senior
-- Drop existing policy
DROP POLICY IF EXISTS "Caregivers can create senior nudges" ON public.ai_nudges;

-- Allow caregivers to create nudges for seniors they manage with consent
-- Super users can create nudges for ANY enrolled senior
CREATE POLICY "Caregivers can create senior nudges"
ON public.ai_nudges
FOR INSERT
TO authenticated
WITH CHECK (
  -- Super users can create for any enrolled senior
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_user'
  )
  OR
  -- Care team members can create nudges for seniors they manage with valid consent
  EXISTS (
    SELECT 1 FROM public.senior_care_team sct
    JOIN public.senior_consent_management scm ON sct.senior_id = scm.senior_id
    WHERE sct.senior_id = ai_nudges.user_id
    AND sct.care_provider_id = auth.uid()
    AND sct.can_view_health_data = true
    AND scm.consent_status = 'approved'
    AND scm.caregiver_id = auth.uid()
  )
);

-- Update comment for documentation
COMMENT ON POLICY "Caregivers can create senior nudges" ON public.ai_nudges IS 
'Super users can create nudges for any enrolled senior. Care team members can create nudges only for seniors with approved consent in senior_consent_management.';