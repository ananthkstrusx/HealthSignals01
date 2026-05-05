-- CRITICAL SECURITY FIX: Add authorization checks to vulnerable RPC functions

-- Fix get_available_services - should check if user has access to services
CREATE OR REPLACE FUNCTION public.get_available_services()
RETURNS TABLE(id uuid, service_name text, description text, category text, is_active boolean)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
    -- Only return services if user is authenticated
    SELECT sc.id, sc.service_name, sc.description, sc.category, sc.is_active
    FROM public.service_catalog sc
    WHERE sc.is_active = true 
    AND auth.uid() IS NOT NULL;
$function$;

-- Fix get_public_pricing - remove public access, require authentication
CREATE OR REPLACE FUNCTION public.get_pricing_for_user(p_region text DEFAULT NULL::text, p_country text DEFAULT NULL::text)
RETURNS TABLE(service_id uuid, region text, country text, price numeric, currency text, billing_period text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
    -- Only return pricing if user is authenticated
    SELECT rp.service_id, rp.region, rp.country, rp.price, rp.currency, rp.billing_period
    FROM public.regional_pricing rp
    JOIN public.service_catalog sc ON sc.id = rp.service_id
    WHERE rp.is_active = true 
    AND sc.is_active = true
    AND (p_region IS NULL OR rp.region = p_region)
    AND (p_country IS NULL OR rp.country = p_country)
    AND auth.uid() IS NOT NULL;
$function$;

-- Fix missing search_path in critical functions
CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
RETURNS user_role
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT role FROM public.profiles WHERE id = user_id AND auth.uid() IS NOT NULL;
$function$;

CREATE OR REPLACE FUNCTION public.is_consent_valid(p_patient_id uuid, p_user_id uuid, p_data_type text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  has_valid_consent BOOLEAN;
BEGIN
  -- Ensure only authenticated users can check consent
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;
  
  -- Only allow users to check consent for themselves or if they're medical staff
  IF auth.uid() != p_user_id AND NOT public.is_medical_staff() THEN
    RETURN false;
  END IF;
  
  SELECT EXISTS (
    SELECT 1 
    FROM public.patient_consents 
    WHERE patient_id = p_patient_id 
    AND granted_to_user_id = p_user_id
    AND status = 'active'
    AND (valid_until IS NULL OR valid_until > now())
    AND (
      scope = 'full' 
      OR (scope = 'vitals_only' AND p_data_type = 'vitals')
      OR (scope = 'notes_only' AND p_data_type = 'notes')
      OR (scope = 'limited_time')
      OR (custom_scope->p_data_type)::boolean = true
    )
  ) INTO has_valid_consent;
  
  RETURN has_valid_consent;
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_admin_in_organization(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Only allow checking if authenticated and either checking own status or is admin
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;
  
  IF auth.uid() != p_user_id AND NOT public.is_admin_secure() THEN
    RETURN false;
  END IF;
  
  RETURN EXISTS (
    SELECT 1 
    FROM public.profiles
    WHERE id = p_user_id AND role = 'super_user'
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_user_organization(p_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_organization_id UUID;
BEGIN
  -- Only allow if authenticated and either checking own org or is admin
  IF auth.uid() IS NULL THEN
    RETURN NULL;
  END IF;
  
  IF auth.uid() != p_user_id AND NOT public.is_admin_secure() THEN
    RETURN NULL;
  END IF;
  
  SELECT organization_id INTO v_organization_id
  FROM public.profiles
  WHERE id = p_user_id;
  
  RETURN v_organization_id;
END;
$function$;