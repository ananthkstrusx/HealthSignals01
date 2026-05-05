-- UNIVERSAL FIX: Set search_path on ALL public functions missing it
-- Apply 'public, auth' for SECURITY DEFINER and 'public' for others
DO $$
DECLARE
  rec RECORD;
  fixed_count INTEGER := 0;
BEGIN
  FOR rec IN 
    SELECT 
      p.oid,
      n.nspname AS schema_name,
      p.proname,
      pg_get_function_identity_arguments(p.oid) AS args,
      p.prosecdef,
      p.prokind
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind = 'f'  -- regular functions only
      AND NOT EXISTS (
        SELECT 1 FROM pg_proc p2 
        WHERE p2.oid = p.oid 
          AND p2.proconfig IS NOT NULL 
          AND array_to_string(p2.proconfig, ',') LIKE '%search_path%'
      )
  LOOP
    BEGIN
      IF rec.prosecdef THEN
        EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public, auth', rec.schema_name, rec.proname, rec.args);
      ELSE
        EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public', rec.schema_name, rec.proname, rec.args);
      END IF;
      fixed_count := fixed_count + 1;
      RAISE NOTICE 'Fixed search_path for %.(%): %', rec.proname, rec.args, CASE WHEN rec.prosecdef THEN 'public, auth' ELSE 'public' END;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'Could not alter function %.(%): %', rec.proname, rec.args, SQLERRM;
    END;
  END LOOP;
  RAISE NOTICE 'Total functions updated: %', fixed_count;
END $$;

-- Explicitly fix known clinical data functions (ensure correct signatures)
DO $$
BEGIN
  -- SECURITY DEFINER functions should include auth in search_path
  PERFORM 1 FROM pg_proc WHERE proname = 'get_user_encounters' AND pronamespace = 'public'::regnamespace;
  IF FOUND THEN
    ALTER FUNCTION public.get_user_encounters(uuid) SET search_path = public, auth;
  END IF;

  PERFORM 1 FROM pg_proc WHERE proname = 'get_user_clinical_notes' AND pronamespace = 'public'::regnamespace;
  IF FOUND THEN
    ALTER FUNCTION public.get_user_clinical_notes(uuid) SET search_path = public, auth;
  END IF;

  PERFORM 1 FROM pg_proc WHERE proname = 'insert_encounter' AND pronamespace = 'public'::regnamespace;
  IF FOUND THEN
    ALTER FUNCTION public.insert_encounter(uuid, text, text, timestamp with time zone, text, text, text, text)
      SET search_path = public, auth;
  END IF;

  PERFORM 1 FROM pg_proc WHERE proname = 'insert_clinical_note' AND pronamespace = 'public'::regnamespace;
  IF FOUND THEN
    ALTER FUNCTION public.insert_clinical_note(uuid, text, text, timestamp with time zone, text, text, text)
      SET search_path = public, auth;
  END IF;
END $$;