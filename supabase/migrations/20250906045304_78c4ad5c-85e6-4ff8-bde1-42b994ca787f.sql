-- Fix remaining overly permissive policies safely
DROP POLICY IF EXISTS "Anyone can view multimodal questions" ON public.forecura_multimodal_questions;
DROP POLICY IF EXISTS "Anyone can view permissions" ON public.permissions;  
DROP POLICY IF EXISTS "Authenticated users can view permissions" ON public.permissions;
DROP POLICY IF EXISTS "Users can view SLA definitions" ON public.sla_definitions;

-- Add the secure medical provider policy for multimodal questions
CREATE POLICY "Authenticated medical providers can view multimodal questions"
ON public.forecura_multimodal_questions
FOR SELECT 
TO authenticated
USING (is_medical_provider_secure());