-- IDENTIFY THE EXACT LAST FUNCTION AND FIX IT
-- Use a comprehensive query to find the stubborn function
DO $$
DECLARE
  func_info RECORD;
  function_count INTEGER := 0;
BEGIN
  RAISE NOTICE '=== FINAL FUNCTION IDENTIFICATION ===';
  
  -- Get ALL functions without search_path, including aggregates, window functions, etc.
  FOR func_info IN 
    SELECT 
      p.oid,
      n.nspname AS schema_name,
      p.proname,
      pg_get_function_identity_arguments(p.oid) AS args,
      p.prosecdef,
      p.prokind,
      CASE p.prokind 
        WHEN 'f' THEN 'function'
        WHEN 'p' THEN 'procedure'
        WHEN 'a' THEN 'aggregate'
        WHEN 'w' THEN 'window'
        ELSE 'other'
      END as kind_desc,
      p.proconfig,
      pg_get_functiondef(p.oid) as definition
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND NOT EXISTS (
        SELECT 1 FROM pg_proc p2 
        WHERE p2.oid = p.oid 
          AND p2.proconfig IS NOT NULL 
          AND array_to_string(p2.proconfig, ',') LIKE '%search_path%'
      )
    ORDER BY p.prokind, p.proname
  LOOP
    function_count := function_count + 1;
    RAISE NOTICE 'Function %: %.%(%) - Type: %, SECDEF: %', 
      function_count, func_info.schema_name, func_info.proname, func_info.args, 
      func_info.kind_desc, func_info.prosecdef;
    
    -- Try to fix based on function type
    BEGIN
      CASE func_info.prokind
        WHEN 'f' THEN -- regular function
          IF func_info.prosecdef THEN
            EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public, auth', 
                          func_info.schema_name, func_info.proname, func_info.args);
          ELSE
            EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public', 
                          func_info.schema_name, func_info.proname, func_info.args);
          END IF;
          RAISE NOTICE '✓ Fixed function: %', func_info.proname;
          
        WHEN 'p' THEN -- procedure
          EXECUTE format('ALTER PROCEDURE %I.%I(%s) SET search_path = public', 
                        func_info.schema_name, func_info.proname, func_info.args);
          RAISE NOTICE '✓ Fixed procedure: %', func_info.proname;
          
        WHEN 'a' THEN -- aggregate
          EXECUTE format('ALTER AGGREGATE %I.%I(%s) SET search_path = public', 
                        func_info.schema_name, func_info.proname, func_info.args);
          RAISE NOTICE '✓ Fixed aggregate: %', func_info.proname;
          
        ELSE -- other types
          RAISE NOTICE 'Skipping % type: %', func_info.kind_desc, func_info.proname;
      END CASE;
      
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE '✗ Failed to fix %: %', func_info.proname, SQLERRM;
      
      -- Last resort: try without schema qualification
      BEGIN
        EXECUTE format('ALTER FUNCTION %I(%s) SET search_path = public', 
                      func_info.proname, func_info.args);
        RAISE NOTICE '✓ Fixed with fallback: %', func_info.proname;
      EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '✗ Complete failure for: % - %', func_info.proname, SQLERRM;
      END;
    END;
  END LOOP;
  
  RAISE NOTICE '=== SEARCH COMPLETE ===';
  RAISE NOTICE 'Total functions without search_path found: %', function_count;
  
  IF function_count = 0 THEN
    RAISE NOTICE 'SUCCESS: No functions found without search_path!';
  END IF;
END $$;