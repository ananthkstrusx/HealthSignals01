-- Fix Care Notes RLS Policies for Super Users, Org Admins, and Nurses
-- Allow privileged roles to manage care notes in addition to caregivers

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Caregivers can view care notes for their seniors" ON public.senior_care_notes;
DROP POLICY IF EXISTS "Authenticated users can create care notes" ON public.senior_care_notes;
DROP POLICY IF EXISTS "Authors can update their own care notes" ON public.senior_care_notes;
DROP POLICY IF EXISTS "Authors can delete their own care notes" ON public.senior_care_notes;

-- SELECT: Care team and seniors can view notes
CREATE POLICY "Care team can view care notes"
ON public.senior_care_notes
FOR SELECT
USING (
  -- Super users and admins have full access
  public.has_role(auth.uid(), 'super_user')
  OR public.has_role(auth.uid(), 'org_admin')
  OR public.has_role(auth.uid(), 'nurse')
  -- Caregivers can view notes for their assigned seniors
  OR EXISTS (
    SELECT 1 FROM senior_consent_management
    WHERE senior_consent_management.senior_id = senior_care_notes.senior_id
    AND senior_consent_management.caregiver_id = auth.uid()
    AND senior_consent_management.consent_status = 'approved'
  )
  -- The senior can view their own notes
  OR senior_id = auth.uid()
);

-- INSERT: Care team can create notes
CREATE POLICY "Care team can create care notes"
ON public.senior_care_notes
FOR INSERT
WITH CHECK (
  auth.uid() = author_id
  AND (
    -- Super users, admins, and nurses can add notes for any senior
    public.has_role(auth.uid(), 'super_user')
    OR public.has_role(auth.uid(), 'org_admin')
    OR public.has_role(auth.uid(), 'nurse')
    -- Caregivers can add notes for their assigned seniors
    OR EXISTS (
      SELECT 1 FROM senior_consent_management
      WHERE senior_consent_management.senior_id = senior_care_notes.senior_id
      AND senior_consent_management.caregiver_id = auth.uid()
      AND senior_consent_management.consent_status = 'approved'
    )
  )
);

-- UPDATE: Authors and privileged roles can update notes
CREATE POLICY "Care team can update care notes"
ON public.senior_care_notes
FOR UPDATE
USING (
  auth.uid() = author_id
  OR public.has_role(auth.uid(), 'super_user')
  OR public.has_role(auth.uid(), 'org_admin')
)
WITH CHECK (
  auth.uid() = author_id
  OR public.has_role(auth.uid(), 'super_user')
  OR public.has_role(auth.uid(), 'org_admin')
);

-- DELETE: Authors and privileged roles can delete notes
CREATE POLICY "Care team can delete care notes"
ON public.senior_care_notes
FOR DELETE
USING (
  auth.uid() = author_id
  OR public.has_role(auth.uid(), 'super_user')
  OR public.has_role(auth.uid(), 'org_admin')
);