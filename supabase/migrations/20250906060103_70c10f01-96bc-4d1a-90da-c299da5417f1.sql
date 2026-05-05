-- ISOLATE THE STUBBORN FUNCTION: Find exactly which one is causing issues
DO $$
DECLARE
  func_info RECORD;
  problem_count INTEGER := 0;
BEGIN
  RAISE NOTICE '=== IDENTIFYING THE STUBBORN FUNCTION ===';
  
  -- Find the exact function(s) that the linter is complaining about
  FOR func_info IN 
    SELECT 
      p.oid,
      n.nspname AS schema_name,
      p.proname AS function_name,
      pg_get_function_identity_arguments(p.oid) AS args,
      p.prosecdef AS is_security_definer,
      p.prokind AS function_kind,
      p.proconfig AS current_config,
      pg_get_functiondef(p.oid) AS function_definition
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND (
        -- Functions without any search_path configuration
        (p.proconfig IS NULL) OR 
        -- Functions where search_path is not properly set
        (NOT (array_to_string(p.proconfig, ',') LIKE '%search_path%'))
      )
    ORDER BY p.prosecdef DESC, p.proname
  LOOP
    problem_count := problem_count + 1;
    
    RAISE NOTICE '=== PROBLEM FUNCTION % ===', problem_count;
    RAISE NOTICE 'Schema: %', func_info.schema_name;
    RAISE NOTICE 'Name: %', func_info.function_name;
    RAISE NOTICE 'Args: %', func_info.args;
    RAISE NOTICE 'Security Definer: %', func_info.is_security_definer;
    RAISE NOTICE 'Kind: %', func_info.function_kind;
    RAISE NOTICE 'Current Config: %', func_info.current_config;
    RAISE NOTICE 'Definition (first 200 chars): %', LEFT(func_info.function_definition, 200);
    RAISE NOTICE '================================';
    
    -- Try to categorize the function
    IF func_info.function_name LIKE '%trigger%' OR func_info.function_name LIKE '%update%' THEN
      RAISE NOTICE 'ANALYSIS: This appears to be a trigger function';
    ELSIF func_info.function_name LIKE '%auth%' OR func_info.function_name LIKE '%user%' THEN
      RAISE NOTICE 'ANALYSIS: This appears to be an authentication function';
    ELSIF func_info.function_name LIKE '%get%' OR func_info.function_name LIKE '%select%' THEN
      RAISE NOTICE 'ANALYSIS: This appears to be a data retrieval function';
    ELSE
      RAISE NOTICE 'ANALYSIS: Function type unclear - needs manual review';
    END IF;
  END LOOP;
  
  RAISE NOTICE '=== SUMMARY ===';
  RAISE NOTICE 'Total problematic functions found: %', problem_count;
  
  IF problem_count = 0 THEN
    RAISE NOTICE 'STRANGE: No problematic functions found, but linter still reports issues';
  ELSIF problem_count = 1 THEN
    RAISE NOTICE 'SUCCESS: Found the single stubborn function!';
  ELSE
    RAISE NOTICE 'Multiple functions still need attention';
  END IF;
END $$;