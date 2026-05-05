-- Fix critical security issue: Healthcare System Configuration Data Exposed to Public
-- Part 1: Fix ai_service_permissions table - remove public access

DROP POLICY IF EXISTS "All authenticated users can view AI service permissions" ON public.ai_service_permissions;
DROP POLICY IF EXISTS "Read AI service permissions" ON public.ai_service_permissions;
DROP POLICY IF EXISTS "Only admins can modify AI permissions" ON public.ai_service_permissions;

-- Create secure policies for ai_service_permissions 
CREATE POLICY "Admin can read AI service permissions" ON public.ai_service_permissions
    FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() 
        AND role IN ('super_user', 'org_admin')
    ));