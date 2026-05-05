-- Fix 1: Scope documents bucket DELETE and UPDATE to file owner
DROP POLICY IF EXISTS "Users can delete documents" ON storage.objects;
CREATE POLICY "Users can delete own documents" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'documents' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can update documents" ON storage.objects;
CREATE POLICY "Users can update own documents" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'documents' AND
    (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'documents' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Fix 2: Remove organization_id IS NULL branch from medical_teams SELECT
DROP POLICY IF EXISTS "Org members can view medical teams" ON public.medical_teams;
-- The other two SELECT policies already cover org-scoped and admin access adequately

-- Fix 3: Revoke direct SELECT on oauth password columns from anon/authenticated
-- Only service_role (edge functions) should read these
REVOKE ALL ON public.disease_progression_settings FROM anon;
REVOKE ALL ON public.disease_progression_settings FROM authenticated;

-- Re-grant SELECT on non-sensitive columns only
GRANT SELECT (
  id, user_id, cvd, liver, prediabetes, copd, ckd,
  created_at, updated_at,
  cvd_api_url, liver_api_url, prediabetes_api_url, copd_api_url, ckd_api_url
) ON public.disease_progression_settings TO authenticated;

-- Grant INSERT and UPDATE on all columns (needed for settings management)
GRANT INSERT, UPDATE ON public.disease_progression_settings TO authenticated;

-- Re-enable RLS policies (REVOKE/GRANT doesn't remove them, but ensure they still apply)
ALTER TABLE public.disease_progression_settings ENABLE ROW LEVEL SECURITY;