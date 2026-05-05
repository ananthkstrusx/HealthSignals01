-- Fix critical security issue: Healthcare System Configuration Data Exposed to Public
-- Part 2: Fix pricing and service catalog tables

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