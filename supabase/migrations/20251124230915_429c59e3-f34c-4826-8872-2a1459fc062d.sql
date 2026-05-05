-- Add policy for seniors to read profiles of their care team members
CREATE POLICY "Seniors can view their care team provider profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM public.senior_care_team sct
    WHERE sct.care_provider_id = profiles.id
    AND sct.senior_id = auth.uid()
  )
);

-- Add policy for seniors to read roles of their care team members
CREATE POLICY "Seniors can view their care team provider roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM public.senior_care_team sct
    WHERE sct.care_provider_id = user_roles.user_id
    AND sct.senior_id = auth.uid()
  )
);