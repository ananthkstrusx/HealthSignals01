
-- Fix 1: organization_users - remove ALL policy that exposes password_hash to superusers
DROP POLICY IF EXISTS "Superusers can manage organization users" ON public.organization_users;
-- Superusers already have INSERT/UPDATE/DELETE via the existing admin policies, so no replacement needed.

-- Fix 2: ECG images - replace all policies with owner-scoped versions
DROP POLICY IF EXISTS "Allow authenticated users to upload ECG images" ON storage.objects;
CREATE POLICY "Allow authenticated users to upload ECG images" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'ecg_images' 
    AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Allow authenticated users to view ECG images" ON storage.objects;
CREATE POLICY "Allow authenticated users to view ECG images" ON storage.objects
FOR SELECT TO authenticated
USING (
    bucket_id = 'ecg_images' 
    AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Allow users to update their own ECG images" ON storage.objects;
CREATE POLICY "Allow users to update their own ECG images" ON storage.objects
FOR UPDATE TO authenticated
USING (
    bucket_id = 'ecg_images' 
    AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Allow users to delete their own ECG images" ON storage.objects;
CREATE POLICY "Allow users to delete their own ECG images" ON storage.objects
FOR DELETE TO authenticated
USING (
    bucket_id = 'ecg_images' 
    AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Fix 2b: Multimodal eye files - replace all policies with owner-scoped versions
DROP POLICY IF EXISTS "Allow authenticated users to upload multimodal eye files" ON storage.objects;
CREATE POLICY "Allow authenticated users to upload multimodal eye files" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'multimodal-eye-files' 
    AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Allow authenticated users to view multimodal eye files" ON storage.objects;
CREATE POLICY "Allow authenticated users to view multimodal eye files" ON storage.objects
FOR SELECT TO authenticated
USING (
    bucket_id = 'multimodal-eye-files' 
    AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Allow users to update their own multimodal eye files" ON storage.objects;
CREATE POLICY "Allow users to update their own multimodal eye files" ON storage.objects
FOR UPDATE TO authenticated
USING (
    bucket_id = 'multimodal-eye-files' 
    AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Allow users to delete their own multimodal eye files" ON storage.objects;
CREATE POLICY "Allow users to delete their own multimodal eye files" ON storage.objects
FOR DELETE TO authenticated
USING (
    bucket_id = 'multimodal-eye-files' 
    AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Fix 3: Avatars bucket - add ownership check to INSERT
DROP POLICY IF EXISTS "Authenticated users can upload avatars" ON storage.objects;
CREATE POLICY "Authenticated users can upload avatars" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'avatars' 
    AND (storage.foldername(name))[1] = auth.uid()::text
);
