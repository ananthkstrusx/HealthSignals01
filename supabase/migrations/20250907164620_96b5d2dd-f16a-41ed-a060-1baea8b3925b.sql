-- Fix remaining function search path security issue
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.check_test_abnormal(test_name text, test_value numeric, ref_low numeric, ref_high numeric)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $function$
BEGIN
    RETURN 
        CASE 
            WHEN test_value < ref_low OR test_value > ref_high THEN true
            ELSE false
        END;
END;
$function$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;