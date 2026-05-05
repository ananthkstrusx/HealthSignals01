-- Fix senior_medications table policies and foreign keys

-- 1. Add foreign key constraint for prescribed_by
ALTER TABLE public.senior_medications
DROP CONSTRAINT IF EXISTS senior_medications_prescribed_by_fkey;

ALTER TABLE public.senior_medications
ADD CONSTRAINT senior_medications_prescribed_by_fkey 
FOREIGN KEY (prescribed_by) 
REFERENCES auth.users(id) 
ON DELETE SET NULL;

-- 2. Drop existing INSERT policy
DROP POLICY IF EXISTS "Authorized providers can create medications" ON public.senior_medications;

-- 3. Create security definer function to check if user can prescribe medications
CREATE OR REPLACE FUNCTION public.can_prescribe_medications(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('nurse', 'physician', 'super_user', 'org_admin')
  );
$$;

-- 4. Create new INSERT policy that allows nurses, physicians, and admins
CREATE POLICY "Healthcare providers can create medications" 
ON public.senior_medications
FOR INSERT
WITH CHECK (
  public.can_prescribe_medications(auth.uid()) 
  AND auth.uid() = prescribed_by
);

-- 5. Update SELECT policy to also check for nurses with proper access
DROP POLICY IF EXISTS "Care team can view senior medications" ON public.senior_medications;

CREATE POLICY "Care team can view senior medications" 
ON public.senior_medications
FOR SELECT
USING (
  -- Senior can view their own medications
  auth.uid() = senior_id
  OR
  -- Care team members with health data access can view
  EXISTS (
    SELECT 1
    FROM senior_care_team
    WHERE senior_care_team.senior_id = senior_medications.senior_id
      AND senior_care_team.care_provider_id = auth.uid()
      AND senior_care_team.can_view_health_data = true
  )
  OR
  -- Healthcare providers can view all medications
  public.can_prescribe_medications(auth.uid())
);

-- 6. Ensure UPDATE policy is correct
DROP POLICY IF EXISTS "Prescribers can update their medications" ON public.senior_medications;

CREATE POLICY "Healthcare providers can update medications" 
ON public.senior_medications
FOR UPDATE
USING (
  public.can_prescribe_medications(auth.uid())
)
WITH CHECK (
  public.can_prescribe_medications(auth.uid())
);

-- 7. Add DELETE policy
DROP POLICY IF EXISTS "Healthcare providers can delete medications" ON public.senior_medications;

CREATE POLICY "Healthcare providers can delete medications" 
ON public.senior_medications
FOR DELETE
USING (
  public.can_prescribe_medications(auth.uid())
);