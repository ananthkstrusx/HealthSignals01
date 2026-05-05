
-- Fix Function Search Path Mutable security issue
-- Add SET search_path to functions that are missing it

-- Fix update_ecg_biomarker_updated_at
CREATE OR REPLACE FUNCTION public.update_ecg_biomarker_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

-- Fix update_patient_medical_team_consents_updated_at
CREATE OR REPLACE FUNCTION public.update_patient_medical_team_consents_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

-- Fix update_updated_at_column
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

COMMENT ON FUNCTION public.update_ecg_biomarker_updated_at IS 'Trigger function to update updated_at timestamp - secured with search_path';
COMMENT ON FUNCTION public.update_patient_medical_team_consents_updated_at IS 'Trigger function to update updated_at timestamp - secured with search_path';
COMMENT ON FUNCTION public.update_updated_at_column IS 'Trigger function to update updated_at timestamp - secured with search_path';
