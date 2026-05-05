-- FIX THE FINAL REMAINING FUNCTION WARNING
-- Find and fix the last function missing search_path
DO $$
DECLARE
  rec RECORD;
  found_function BOOLEAN := FALSE;
BEGIN
  -- Identify the last problematic function
  FOR rec IN 
    SELECT 
      p.oid,
      n.nspname AS schema_name,
      p.proname,
      pg_get_function_identity_arguments(p.oid) AS args,
      p.prosecdef,
      p.prokind,
      p.proconfig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND NOT EXISTS (
        SELECT 1 FROM pg_proc p2 
        WHERE p2.oid = p.oid 
          AND p2.proconfig IS NOT NULL 
          AND array_to_string(p2.proconfig, ',') LIKE '%search_path%'
      )
    ORDER BY p.proname
  LOOP
    found_function := TRUE;
    RAISE NOTICE 'Found remaining function: %.%(%) - SECDEF: %, KIND: %', 
      rec.schema_name, rec.proname, rec.args, rec.prosecdef, rec.prokind;
    
    BEGIN
      -- Try to fix with appropriate search_path based on function type
      IF rec.prosecdef THEN
        EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public, auth', 
                      rec.schema_name, rec.proname, rec.args);
        RAISE NOTICE 'Fixed SECURITY DEFINER function: %', rec.proname;
      ELSE
        EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public', 
                      rec.schema_name, rec.proname, rec.args);
        RAISE NOTICE 'Fixed regular function: %', rec.proname;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'Could not fix function %: %', rec.proname, SQLERRM;
      
      -- Try alternative approaches
      BEGIN
        -- Try without schema qualification
        EXECUTE format('ALTER FUNCTION %I(%s) SET search_path = public', 
                      rec.proname, rec.args);
        RAISE NOTICE 'Fixed with alternative approach: %', rec.proname;
      EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'All approaches failed for: %', rec.proname;
      END;
    END;
  END LOOP;
  
  IF NOT found_function THEN
    RAISE NOTICE 'No problematic functions found - all should be fixed!';
  END IF;
END $$;

-- Also ensure no triggers or procedures are missing search_path
DO $$
DECLARE
  trigger_rec RECORD;
BEGIN
  -- Check for triggers that might be causing issues
  FOR trigger_rec IN
    SELECT 
      p.proname,
      pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind IN ('f', 'p')  -- functions and procedures
      AND p.proname LIKE '%trigger%' OR p.proname LIKE '%update%'
      AND NOT EXISTS (
        SELECT 1 FROM pg_proc p2 
        WHERE p2.oid = p.oid 
          AND p2.proconfig IS NOT NULL 
          AND array_to_string(p2.proconfig, ',') LIKE '%search_path%'
      )
  LOOP
    BEGIN
      EXECUTE format('ALTER FUNCTION public.%I(%s) SET search_path = public', 
                    trigger_rec.proname, trigger_rec.args);
      RAISE NOTICE 'Fixed trigger/update function: %', trigger_rec.proname;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'Could not fix trigger function %: %', trigger_rec.proname, SQLERRM;
    END;
  END LOOP;
END $$;