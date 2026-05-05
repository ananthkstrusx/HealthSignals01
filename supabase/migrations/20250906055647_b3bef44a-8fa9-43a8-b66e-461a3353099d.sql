-- NUCLEAR OPTION: Fix absolutely everything that could be missing search_path
-- This covers all edge cases including system functions and special cases

-- Step 1: Handle all function types including those we might have missed
DO $$
DECLARE
  func_rec RECORD;
  attempts INTEGER := 0;
  fixes INTEGER := 0;
BEGIN
  RAISE NOTICE '=== COMPREHENSIVE FUNCTION SEARCH_PATH FIX ===';
  
  -- Get EVERYTHING in public schema that could need search_path
  FOR func_rec IN 
    SELECT 
      p.oid,
      n.nspname,
      p.proname,
      pg_get_function_identity_arguments(p.oid) as args,
      p.prosecdef,
      p.prokind,
      p.proconfig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
    ORDER BY p.proname
  LOOP
    -- Check if this function already has search_path
    IF func_rec.proconfig IS NULL OR 
       NOT (array_to_string(func_rec.proconfig, ',') LIKE '%search_path%') THEN
      
      attempts := attempts + 1;
      RAISE NOTICE 'Attempting to fix: %.% (kind: %)', func_rec.nspname, func_rec.proname, func_rec.prokind;
      
      BEGIN
        -- Try different approaches based on function kind
        CASE func_rec.prokind
          WHEN 'f' THEN -- function
            IF func_rec.prosecdef THEN
              EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public, auth', 
                            func_rec.nspname, func_rec.proname, func_rec.args);
            ELSE
              EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public', 
                            func_rec.nspname, func_rec.proname, func_rec.args);
            END IF;
            
          WHEN 'p' THEN -- procedure
            EXECUTE format('ALTER PROCEDURE %I.%I(%s) SET search_path = public', 
                          func_rec.nspname, func_rec.proname, func_rec.args);
            
          WHEN 'a' THEN -- aggregate
            EXECUTE format('ALTER AGGREGATE %I.%I(%s) SET search_path = public', 
                          func_rec.nspname, func_rec.proname, func_rec.args);
                          
          WHEN 'w' THEN -- window function
            RAISE NOTICE 'Skipping window function: %', func_rec.proname;
            CONTINUE;
            
          ELSE
            RAISE NOTICE 'Unknown function kind %, trying as function: %', func_rec.prokind, func_rec.proname;
            EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public', 
                          func_rec.nspname, func_rec.proname, func_rec.args);
        END CASE;
        
        fixes := fixes + 1;
        RAISE NOTICE 'Successfully fixed: %', func_rec.proname;
        
      EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Could not fix %: %', func_rec.proname, SQLERRM;
      END;
    END IF;
  END LOOP;
  
  RAISE NOTICE 'Summary: % attempts, % successful fixes', attempts, fixes;
END $$;

-- Step 2: Special handling for any remaining system or overloaded functions
DO $$
DECLARE
  remaining_funcs INTEGER;
BEGIN
  SELECT COUNT(*) INTO remaining_funcs
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND (p.proconfig IS NULL OR 
         NOT (array_to_string(p.proconfig, ',') LIKE '%search_path%'));
         
  RAISE NOTICE 'Functions still without search_path: %', remaining_funcs;
  
  -- If there are still functions, let's see what they are
  IF remaining_funcs > 0 THEN
    RAISE NOTICE 'Remaining problematic functions:';
    FOR rec IN 
      SELECT p.proname, pg_get_function_identity_arguments(p.oid) as args, p.prokind
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public'
        AND (p.proconfig IS NULL OR 
             NOT (array_to_string(p.proconfig, ',') LIKE '%search_path%'))
      LIMIT 5
    LOOP
      RAISE NOTICE '- %(%)', rec.proname, rec.args;
    END LOOP;
  END IF;
END $$;