
-- Fix the security definer view warning by setting SECURITY INVOKER
ALTER VIEW public.organization_users_safe SET (security_invoker = on);
