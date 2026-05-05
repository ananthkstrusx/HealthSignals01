
-- Fix 3: Remove public access policy on neuropsych-recordings bucket
-- and replace with authenticated owner-scoped policy

DROP POLICY IF EXISTS "Public access to approved recordings" ON storage.objects;

-- Create owner-scoped policy for neuropsych-recordings
CREATE POLICY "Users can access own neuropsych recordings"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'neuropsych-recordings'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
