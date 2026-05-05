-- Fix medical_teams policy referencing non-existent column
DROP POLICY IF EXISTS "medical_teams_select_restricted" ON public.medical_teams;

CREATE POLICY "medical_teams_select_restricted"
ON public.medical_teams FOR SELECT
TO authenticated
USING (
  public.is_admin_or_super_user()
  OR auth.uid() = created_by
  OR EXISTS (
    SELECT 1 FROM public.patient_consents pc
    WHERE pc.granted_to_user_id = medical_teams.created_by
      AND pc.patient_id = auth.uid()
      AND pc.status = 'active'
      AND (pc.valid_until IS NULL OR pc.valid_until > now())
  )
);