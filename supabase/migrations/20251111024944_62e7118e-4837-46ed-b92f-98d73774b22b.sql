-- SECURITY FIX: Add search_path to functions missing it
-- This prevents potential SQL injection through schema manipulation

-- Fix update_organization_domains_updated_at
CREATE OR REPLACE FUNCTION public.update_organization_domains_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

-- Fix update_role_approval_updated_at
CREATE OR REPLACE FUNCTION public.update_role_approval_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

-- Fix update_updated_at_column (generic timestamp update function)
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;