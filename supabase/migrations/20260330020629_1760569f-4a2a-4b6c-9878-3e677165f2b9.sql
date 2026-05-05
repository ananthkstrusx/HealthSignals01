
-- Fix 2: Replace overly permissive storage policies on ai-scans and documents buckets
-- with user-folder-scoped policies

-- Drop existing permissive policies
DROP POLICY IF EXISTS "Users can view scans" ON storage.objects;
DROP POLICY IF EXISTS "Users can view documents" ON storage.objects;

-- Create user-scoped SELECT policy for ai-scans bucket
CREATE POLICY "Users can view own scans"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'ai-scans'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Create user-scoped SELECT policy for documents bucket
CREATE POLICY "Users can view own documents"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
