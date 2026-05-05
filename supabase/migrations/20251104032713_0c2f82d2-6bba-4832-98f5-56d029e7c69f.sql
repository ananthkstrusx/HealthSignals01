-- Add super user policies for senior_consent_management

-- Super users can view all consent records
CREATE POLICY "Super users can view all consents"
  ON public.senior_consent_management FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND (
        auth.users.raw_user_meta_data->>'role' = 'superuser'
        OR auth.users.raw_user_meta_data->>'isApprovedForSuperUser' = 'true'
      )
    )
  );

-- Super users can update all consent records (approve on behalf of seniors)
CREATE POLICY "Super users can update all consents"
  ON public.senior_consent_management FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND (
        auth.users.raw_user_meta_data->>'role' = 'superuser'
        OR auth.users.raw_user_meta_data->>'isApprovedForSuperUser' = 'true'
      )
    )
  );

-- Super users can insert consent records
CREATE POLICY "Super users can create consents"
  ON public.senior_consent_management FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND (
        auth.users.raw_user_meta_data->>'role' = 'superuser'
        OR auth.users.raw_user_meta_data->>'isApprovedForSuperUser' = 'true'
      )
    )
  );