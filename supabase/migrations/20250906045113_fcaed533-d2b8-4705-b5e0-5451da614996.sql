-- Continue fixing overly permissive policies
DROP POLICY IF EXISTS "Anyone can view multimodal questions" ON public.forecura_multimodal_questions;
DROP POLICY IF EXISTS "Anyone can view permissions" ON public.permissions;  
DROP POLICY IF EXISTS "Authenticated users can view permissions" ON public.permissions;
DROP POLICY IF EXISTS "Everyone can view pulmonary reference ranges" ON public.pulmonary_reference_ranges;
DROP POLICY IF EXISTS "Users can view SLA definitions" ON public.sla_definitions;

-- Create secure replacement policies
CREATE POLICY "Authenticated medical providers can view multimodal questions"
ON public.forecura_multimodal_questions
FOR SELECT 
TO authenticated
USING (is_medical_provider_secure());

CREATE POLICY "Authenticated users can view pulmonary reference ranges"
ON public.pulmonary_reference_ranges  
FOR SELECT
TO authenticated
USING (true);