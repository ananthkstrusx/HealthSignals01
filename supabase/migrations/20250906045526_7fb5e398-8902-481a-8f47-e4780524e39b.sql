-- Just remove the overly permissive public access policies
DROP POLICY IF EXISTS "Anyone can view multimodal questions" ON public.forecura_multimodal_questions;
DROP POLICY IF EXISTS "Anyone can view permissions" ON public.permissions;  
DROP POLICY IF EXISTS "Authenticated users can view permissions" ON public.permissions;
DROP POLICY IF EXISTS "Users can view SLA definitions" ON public.sla_definitions;