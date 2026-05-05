-- Complete the security fix: Part 2 - Fix remaining tables and add policies
-- This addresses the rest of the critical security issue

-- Fix regional_pricing table - remove public read access
DROP POLICY IF EXISTS "Users can view active pricing" ON public.regional_pricing;

-- Create secure policy for regional_pricing 
CREATE POLICY "Admin can read pricing data" ON public.regional_pricing
    FOR SELECT  
    USING (EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() 
        AND role IN ('super_user', 'org_admin')
    ));

-- Fix service_catalog table - remove public read access  
DROP POLICY IF EXISTS "Users can view active services" ON public.service_catalog;

-- Create secure policy for service_catalog
CREATE POLICY "Admin can read service catalog" ON public.service_catalog
    FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() 
        AND role IN ('super_user', 'org_admin')
    ));

-- Add policies for tables with RLS enabled but no policies
-- country_currency_defaults
CREATE POLICY "Admin can manage currency defaults" ON public.country_currency_defaults
    FOR ALL
    USING (EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() 
        AND role IN ('super_user', 'org_admin')
    ))
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() 
        AND role IN ('super_user', 'org_admin')
    ));

-- educational_contents  
CREATE POLICY "Admin can manage educational content" ON public.educational_contents
    FOR ALL
    USING (EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() 
        AND role IN ('super_user', 'org_admin')
    ))
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() 
        AND role IN ('super_user', 'org_admin')
    ));

-- Create secure functions for legitimate frontend use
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