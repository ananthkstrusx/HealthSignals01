-- Fix mutable search_path security issue by setting explicit search_path
ALTER FUNCTION public.update_synthetic_pipeline_updated_at() 
SET search_path = public;