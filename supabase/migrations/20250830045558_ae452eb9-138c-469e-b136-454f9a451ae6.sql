-- Fix critical security issue: Remove public access to AI service permissions
-- Part 1: Fix ai_service_permissions table only

-- Remove dangerous public policies
DROP POLICY IF EXISTS "All authenticated users can view AI service permissions" ON public.ai_service_permissions;
DROP POLICY IF EXISTS "Read AI service permissions" ON public.ai_service_permissions;