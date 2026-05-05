
-- Fix 2: Restrict acuvital_calibration_change_audit SELECT to owner + privileged roles
-- Drop the overly permissive SELECT policy
DROP POLICY IF EXISTS "Super users can view calibration audit" ON public.acuvital_calibration_change_audit;

-- Create owner-scoped SELECT policy
CREATE POLICY "Users can view own calibration audit"
ON public.acuvital_calibration_change_audit
FOR SELECT
TO authenticated
USING (
  changed_by = auth.uid()
  OR public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'super_user')
);

-- Also fix the INSERT policy to be owner-scoped
DROP POLICY IF EXISTS "Super users can insert calibration audit" ON public.acuvital_calibration_change_audit;

CREATE POLICY "Users can insert own calibration audit"
ON public.acuvital_calibration_change_audit
FOR INSERT
TO authenticated
WITH CHECK (
  changed_by = auth.uid()
  OR public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'super_user')
);

-- Fix UPDATE policy similarly
DROP POLICY IF EXISTS "Super users can update calibration audit" ON public.acuvital_calibration_change_audit;

CREATE POLICY "Admins can update calibration audit"
ON public.acuvital_calibration_change_audit
FOR UPDATE
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'super_user')
);
