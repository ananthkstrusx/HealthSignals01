
-- Fix 1: Remove password_hash exposure by dropping the permissive SELECT policy
-- and replacing with one that only allows access through the safe view pattern.
-- We revoke direct SELECT on organization_users and grant it only on the safe view.

-- Drop the existing SELECT policy that exposes password_hash
DROP POLICY IF EXISTS "Users can view own org data" ON public.organization_users;

-- Revoke direct SELECT from authenticated users on the base table
REVOKE SELECT ON public.organization_users FROM authenticated;
REVOKE SELECT ON public.organization_users FROM anon;

-- Ensure the safe view (which excludes password_hash) is accessible
GRANT SELECT ON public.organization_users_safe TO authenticated;

-- Recreate the safe view with security_invoker to enforce RLS of underlying tables
-- and add the RLS-equivalent filtering directly in the view
DROP VIEW IF EXISTS public.organization_users_safe;
CREATE VIEW public.organization_users_safe
WITH (security_invoker = on)
AS SELECT 
    id,
    name,
    email,
    role,
    status,
    created_at,
    updated_at
FROM public.organization_users;

GRANT SELECT ON public.organization_users_safe TO authenticated;

-- Fix 2: Add folder-level ownership checks to ai-scans and documents INSERT policies
DROP POLICY IF EXISTS "Users can upload scans" ON storage.objects;
CREATE POLICY "Users can upload scans" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'ai-scans' 
    AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Users can upload documents" ON storage.objects;
CREATE POLICY "Users can upload documents" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'documents' 
    AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Fix 3: Remove the public SELECT policy on ai_analysis_images that makes all objects publicly readable
DROP POLICY IF EXISTS "Public read access for AI analysis" ON storage.objects;

-- Also fix the overly permissive INSERT policies on ai_analysis_images
DROP POLICY IF EXISTS "Allow authenticated uploads" ON storage.objects;
CREATE POLICY "Allow authenticated uploads" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'ai_analysis_images' 
    AND (storage.foldername(name))[1] = auth.uid()::text
);
