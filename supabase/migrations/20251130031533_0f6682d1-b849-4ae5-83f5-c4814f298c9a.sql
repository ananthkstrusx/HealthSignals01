-- Fix search_path security warnings for MFA functions
-- Set search_path to empty for SECURITY DEFINER functions

ALTER FUNCTION public.role_requires_mfa(UUID) SET search_path = '';
ALTER FUNCTION public.require_aal2_for_admins() SET search_path = '';
ALTER FUNCTION public.update_mfa_requirements_updated_at() SET search_path = '';
