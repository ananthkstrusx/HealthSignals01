-- FINAL CORRECTED PASS: set search_path on any remaining routines
-- Functions
DO $$
DECLARE r RECORD; fixed int := 0; BEGIN
  FOR r IN 
    SELECT n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) AS args, p.prosecdef
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind = 'f'
      AND (p.proconfig IS NULL OR array_to_string(p.proconfig, ',') NOT LIKE '%search_path%')
  LOOP
    BEGIN
      IF r.prosecdef THEN
        EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public, auth', r.nspname, r.proname, r.args);
      ELSE
        EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public', r.nspname, r.proname, r.args);
      END IF;
      fixed := fixed + 1;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'Failed to alter function %.%(%): %', r.nspname, r.proname, r.args, SQLERRM;
    END;
  END LOOP;
  RAISE NOTICE 'Functions fixed: %', fixed;
END $$;

-- Procedures
DO $$
DECLARE r RECORD; fixed int := 0; BEGIN
  FOR r IN 
    SELECT n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind = 'p'
      AND (p.proconfig IS NULL OR array_to_string(p.proconfig, ',') NOT LIKE '%search_path%')
  LOOP
    BEGIN
      EXECUTE format('ALTER PROCEDURE %I.%I(%s) SET search_path = public', r.nspname, r.proname, r.args);
      fixed := fixed + 1;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'Failed to alter procedure %.%(%): %', r.nspname, r.proname, r.args, SQLERRM;
    END;
  END LOOP;
  RAISE NOTICE 'Procedures fixed: %', fixed;
END $$;

-- Aggregates
DO $$
DECLARE r RECORD; fixed int := 0; BEGIN
  FOR r IN 
    SELECT n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind = 'a'
      AND (p.proconfig IS NULL OR array_to_string(p.proconfig, ',') NOT LIKE '%search_path%')
  LOOP
    BEGIN
      EXECUTE format('ALTER AGGREGATE %I.%I(%s) SET search_path = public', r.nspname, r.proname, r.args);
      fixed := fixed + 1;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'Failed to alter aggregate %.%(%): %', r.nspname, r.proname, r.args, SQLERRM;
    END;
  END LOOP;
  RAISE NOTICE 'Aggregates fixed: %', fixed;
END $$;