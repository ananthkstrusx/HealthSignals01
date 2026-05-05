-- Senior Care AI Nudging Hub - RLS Policies
-- Ensure care team members can only access nudges for their assigned seniors

-- Drop existing policies if any
DROP POLICY IF EXISTS "Caregivers can view senior nudges" ON public.ai_nudges;
DROP POLICY IF EXISTS "Caregivers can create senior nudges" ON public.ai_nudges;
DROP POLICY IF EXISTS "Caregivers can update senior nudges" ON public.ai_nudges;
DROP POLICY IF EXISTS "Seniors can view their own nudges" ON public.ai_nudges;

-- Allow caregivers to view nudges for seniors they manage
CREATE POLICY "Caregivers can view senior nudges"
ON public.ai_nudges
FOR SELECT
TO authenticated
USING (
  -- Super users can view all
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_user'
  )
  OR
  -- Care team members can view nudges for their assigned seniors
  EXISTS (
    SELECT 1 FROM public.senior_care_team
    WHERE senior_care_team.senior_id = ai_nudges.user_id
    AND senior_care_team.care_provider_id = auth.uid()
    AND senior_care_team.can_view_health_data = true
  )
  OR
  -- Seniors can view their own nudges
  auth.uid() = ai_nudges.user_id
);

-- Allow caregivers to create nudges for seniors they manage with consent
CREATE POLICY "Caregivers can create senior nudges"
ON public.ai_nudges
FOR INSERT
TO authenticated
WITH CHECK (
  -- Super users can create for anyone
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

-- Allow caregivers to update nudges for seniors they manage
CREATE POLICY "Caregivers can update senior nudges"
ON public.ai_nudges
FOR UPDATE
TO authenticated
USING (
  -- Super users can update all
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_user'
  )
  OR
  -- Care team members can update nudges for their assigned seniors
  EXISTS (
    SELECT 1 FROM public.senior_care_team
    WHERE senior_care_team.senior_id = ai_nudges.user_id
    AND senior_care_team.care_provider_id = auth.uid()
    AND senior_care_team.can_view_health_data = true
  )
);

-- Allow seniors to view their own nudges (read-only)
CREATE POLICY "Seniors can view their own nudges"
ON public.ai_nudges
FOR SELECT
TO authenticated
USING (
  auth.uid() = ai_nudges.user_id
);

-- Ensure behavioral_nudge_responses policies allow caregivers to see responses
DROP POLICY IF EXISTS "Caregivers can view senior nudge responses" ON public.behavioral_nudge_responses;

CREATE POLICY "Caregivers can view senior nudge responses"
ON public.behavioral_nudge_responses
FOR SELECT
TO authenticated
USING (
  -- Super users can view all
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_user'
  )
  OR
  -- Care team members can view responses for their assigned seniors
  EXISTS (
    SELECT 1 FROM public.senior_care_team
    WHERE senior_care_team.senior_id = behavioral_nudge_responses.user_id
    AND senior_care_team.care_provider_id = auth.uid()
    AND senior_care_team.can_view_health_data = true
  )
  OR
  -- Users can view their own responses
  auth.uid() = behavioral_nudge_responses.user_id
);

-- Add comment for documentation
COMMENT ON POLICY "Caregivers can view senior nudges" ON public.ai_nudges IS 
'Care team members can view nudges for seniors they manage through senior_care_team. Seniors can view their own nudges.';

COMMENT ON POLICY "Caregivers can create senior nudges" ON public.ai_nudges IS 
'Care team members can create nudges only for seniors with approved consent in senior_consent_management.';