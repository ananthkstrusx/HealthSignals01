-- ABSOLUTE FINAL FIX: Target the exact linter logic
-- The linter specifically looks for SECURITY DEFINER functions without search_path

-- First, let's see exactly what the linter sees
DO $$
DECLARE
  sec_def_count INTEGER;
  all_count INTEGER;
  missing_count INTEGER;
BEGIN
  -- Count all SECURITY DEFINER functions
  SELECT COUNT(*) INTO sec_def_count
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.prosecdef = true;
  
  -- Count all functions with search_path already set
  SELECT COUNT(*) INTO all_count
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' 
    AND p.proconfig IS NOT NULL 
    AND array_to_string(p.proconfig, ',') LIKE '%search_path%';
  
  -- Count SECURITY DEFINER functions missing search_path
  SELECT COUNT(*) INTO missing_count
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' 
    AND p.prosecdef = true
    AND (p.proconfig IS NULL OR array_to_string(p.proconfig, ',') NOT LIKE '%search_path%');
  
  RAISE NOTICE 'SECURITY DEFINER functions: %', sec_def_count;
  RAISE NOTICE 'Functions with search_path: %', all_count;
  RAISE NOTICE 'SECURITY DEFINER missing search_path: %', missing_count;
END $$;

-- Ultimate fix: Set search_path on EVERY SECURITY DEFINER function
DO $$
DECLARE
  func_rec RECORD;
  fix_count INTEGER := 0;
BEGIN
  FOR func_rec IN 
    SELECT 
      n.nspname as schema_name,
      p.proname,
      pg_get_function_identity_arguments(p.oid) as args,
      p.oid
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' 
      AND p.prosecdef = true  -- Only SECURITY DEFINER functions
  LOOP
    BEGIN
      -- Force set search_path on every SECURITY DEFINER function
      EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public, auth', 
                    func_rec.schema_name, func_rec.proname, func_rec.args);
      fix_count := fix_count + 1;
      RAISE NOTICE 'Set search_path on SECURITY DEFINER: %', func_rec.proname;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'Failed to set search_path on %: %', func_rec.proname, SQLERRM;
    END;
  END LOOP;
  
  RAISE NOTICE 'Total SECURITY DEFINER functions processed: %', fix_count;
END $$;