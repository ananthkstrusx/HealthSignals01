-- Security fix: Add missing policies for tables with RLS enabled but no policies
-- This completes the critical security issue resolution

-- Add policies for country_currency_defaults (has RLS enabled but no policies)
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

-- Add policies for educational_contents (has RLS enabled but no policies)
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

-- Create secure functions for legitimate frontend access to public data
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