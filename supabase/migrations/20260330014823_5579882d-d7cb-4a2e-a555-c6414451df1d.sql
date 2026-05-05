
-- Fix 1: Create a secure view for organization_users that excludes password_hash
-- and revoke direct SELECT on the table from anon/authenticated

CREATE OR REPLACE VIEW public.organization_users_safe AS
SELECT id, name, email, role, status, created_at, updated_at
FROM public.organization_users;

-- Grant access to the view
GRANT SELECT ON public.organization_users_safe TO anon, authenticated;

-- Revoke direct SELECT on the base table from API roles so password_hash is never returned
REVOKE SELECT ON public.organization_users FROM anon, authenticated;

-- Re-grant INSERT, UPDATE, DELETE so existing write policies still work
GRANT INSERT, UPDATE, DELETE ON public.organization_users TO anon, authenticated;
