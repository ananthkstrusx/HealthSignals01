-- SECURITY FIX: Add search_path to update_senior_care_timestamp function
-- Prevents SQL injection via search_path manipulation

CREATE OR REPLACE FUNCTION public.update_senior_care_timestamp()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

COMMENT ON FUNCTION public.update_senior_care_timestamp() IS 
'Trigger function to update updated_at timestamp. 
SECURITY: SET search_path = public prevents SQL injection via search_path manipulation.';