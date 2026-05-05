-- Add secure functions for legitimate frontend access to configuration data
-- These functions provide controlled access to public information without exposing sensitive details

-- Function to get available services for public display
CREATE OR REPLACE FUNCTION public.get_available_services()
RETURNS TABLE(
    id uuid,
    service_name text,
    description text,
    category text,
    is_active boolean
) 
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
    SELECT id, service_name, description, category, is_active
    FROM public.service_catalog 
    WHERE is_active = true;
$$;

-- Function for getting active pricing for public display
CREATE OR REPLACE FUNCTION public.get_public_pricing(p_region text DEFAULT NULL, p_country text DEFAULT NULL)
RETURNS TABLE(
    service_id uuid,
    region text,
    country text, 
    price numeric,
    currency text,
    billing_period text
)
LANGUAGE sql  
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
    SELECT service_id, region, country, price, currency, billing_period
    FROM public.regional_pricing rp
    JOIN public.service_catalog sc ON sc.id = rp.service_id
    WHERE rp.is_active = true 
    AND sc.is_active = true
    AND (p_region IS NULL OR rp.region = p_region)
    AND (p_country IS NULL OR rp.country = p_country);
$$;