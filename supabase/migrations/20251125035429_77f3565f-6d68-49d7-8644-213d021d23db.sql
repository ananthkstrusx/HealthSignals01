-- Fix medication_compliance RLS policies to allow healthcare providers to record compliance

-- 1. Drop existing INSERT policy
DROP POLICY IF EXISTS "Seniors can record compliance" ON public.medication_compliance;

-- 2. Create new INSERT policy that allows healthcare providers
CREATE POLICY "Healthcare providers can record compliance" 
ON public.medication_compliance
FOR INSERT
WITH CHECK (
  -- Senior can record their own compliance
  auth.uid() = senior_id
  OR
  -- Healthcare provider (nurse, physician, admin) can record compliance
  public.can_prescribe_medications(auth.uid())
  OR
  -- Care team member with proper permissions can record compliance
  EXISTS (
    SELECT 1
    FROM senior_care_team
    WHERE senior_care_team.senior_id = medication_compliance.senior_id
      AND senior_care_team.care_provider_id = auth.uid()
      AND senior_care_team.can_view_health_data = true
  )
);

-- 3. Update SELECT policy to include healthcare providers
DROP POLICY IF EXISTS "Care team can view compliance" ON public.medication_compliance;
DROP POLICY IF EXISTS "Seniors can view their own compliance" ON public.medication_compliance;

CREATE POLICY "View medication compliance" 
ON public.medication_compliance
FOR SELECT
USING (
  -- Senior can view their own compliance
  auth.uid() = senior_id
  OR
  -- Healthcare providers can view all compliance
  public.can_prescribe_medications(auth.uid())
  OR
  -- Care team members with proper permissions can view
  EXISTS (
    SELECT 1
    FROM senior_care_team
    WHERE senior_care_team.senior_id = medication_compliance.senior_id
      AND senior_care_team.care_provider_id = auth.uid()
  )
);

-- 4. Add UPDATE policy for corrections
CREATE POLICY "Healthcare providers can update compliance" 
ON public.medication_compliance
FOR UPDATE
USING (
  public.can_prescribe_medications(auth.uid())
)
WITH CHECK (
  public.can_prescribe_medications(auth.uid())
);

-- 5. Add DELETE policy for removing incorrect entries
CREATE POLICY "Healthcare providers can delete compliance" 
ON public.medication_compliance
FOR DELETE
USING (
  public.can_prescribe_medications(auth.uid())
);