-- FINAL ULTIMATE ATTEMPT: Different approach to find and fix the last function
-- Check for functions that might be in a different state or have special properties

-- First, explicitly set search_path for any extension-created functions
DO $$
DECLARE
  ext_func RECORD;
BEGIN
  -- Look for functions that might be created by extensions
  FOR ext_func IN
    SELECT 
      p.proname,
      pg_get_function_identity_arguments(p.oid) AS args,
      e.extname
    FROM pg_proc p
    LEFT JOIN pg_depend d ON d.objid = p.oid
    LEFT JOIN pg_extension e ON e.oid = d.refobjid
    WHERE p.pronamespace = 'public'::regnamespace
      AND NOT EXISTS (
        SELECT 1 FROM pg_proc p2 
        WHERE p2.oid = p.oid 
          AND p2.proconfig IS NOT NULL 
          AND array_to_string(p2.proconfig, ',') LIKE '%search_path%'
      )
  LOOP
    BEGIN
      EXECUTE format('ALTER FUNCTION public.%I(%s) SET search_path = public', 
                    ext_func.proname, ext_func.args);
      RAISE NOTICE 'Fixed extension function: % (from %)', ext_func.proname, COALESCE(ext_func.extname, 'unknown');
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'Could not fix extension function %: %', ext_func.proname, SQLERRM;
    END;
  END LOOP;
END $$;

-- Try to find functions using a different criteria
DO $$
DECLARE
  mystery_func RECORD;
  attempt_count INTEGER := 0;
BEGIN
  RAISE NOTICE 'Looking for the mystery function with alternative query...';
  
  -- Use pg_proc directly with different filtering
  FOR mystery_func IN
    SELECT 
      p.proname,
      pg_get_function_identity_arguments(p.oid) AS args,
      p.prosecdef,
      p.prokind,
      COALESCE(array_to_string(p.proconfig, ', '), 'NULL') as current_config
    FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace
      AND (p.proconfig IS NULL OR NOT array_to_string(p.proconfig, ',') LIKE '%search_path%')
    ORDER BY p.proname
  LOOP
    attempt_count := attempt_count + 1;
    RAISE NOTICE 'Attempt %: Found function: %(%) - Config: %', 
      attempt_count, mystery_func.proname, mystery_func.args, mystery_func.current_config;
    
    -- Multiple fixing strategies
    BEGIN
      -- Strategy 1: Standard fix
      EXECUTE format('ALTER FUNCTION public.%I(%s) SET search_path = public', 
                    mystery_func.proname, mystery_func.args);
      RAISE NOTICE '✓ Success with strategy 1: %', mystery_func.proname;
    EXCEPTION WHEN OTHERS THEN
      BEGIN
        -- Strategy 2: With SECURITY DEFINER consideration
        IF mystery_func.prosecdef THEN
          EXECUTE format('ALTER FUNCTION public.%I(%s) SET search_path = public, auth', 
                        mystery_func.proname, mystery_func.args);
          RAISE NOTICE '✓ Success with strategy 2 (SECDEF): %', mystery_func.proname;
        END IF;
      EXCEPTION WHEN OTHERS THEN
        BEGIN
          -- Strategy 3: Reset and set
          EXECUTE format('ALTER FUNCTION public.%I(%s) RESET search_path', 
                        mystery_func.proname, mystery_func.args);
          EXECUTE format('ALTER FUNCTION public.%I(%s) SET search_path = public', 
                        mystery_func.proname, mystery_func.args);
          RAISE NOTICE '✓ Success with strategy 3 (reset): %', mystery_func.proname;
        EXCEPTION WHEN OTHERS THEN
          RAISE NOTICE '✗ All strategies failed for: % - %', mystery_func.proname, SQLERRM;
        END;
      END;
    END;
    
    -- Only try first 5 to avoid infinite loops
    IF attempt_count >= 5 THEN
      EXIT;
    END IF;
  END LOOP;
  
  RAISE NOTICE 'Completed mystery function search. Attempts: %', attempt_count;
END $$;