-- FINAL AGGRESSIVE APPROACH: Fix the stubborn 10 functions
-- Use advanced PostgreSQL queries to handle edge cases

-- Step 1: Get the exact OIDs and details of problematic functions
CREATE TEMP TABLE temp_problematic_functions AS
SELECT 
    p.oid,
    p.proname,
    pg_get_function_identity_arguments(p.oid) as args,
    p.prokind,
    p.prosecdef,
    n.nspname as schema_name,
    CASE 
        WHEN array_length(p.proconfig, 1) IS NULL THEN 'NO_CONFIG'
        ELSE array_to_string(p.proconfig, ', ')
    END as current_config
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE p.prosecdef = true 
AND n.nspname = 'public'
AND NOT EXISTS (
    SELECT 1 
    FROM pg_proc p2 
    WHERE p2.oid = p.oid 
    AND p2.proconfig IS NOT NULL 
    AND array_to_string(p2.proconfig, ',') LIKE '%search_path%'
);

-- Step 2: Display what we found
DO $$
DECLARE
    func_record RECORD;
    row_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO row_count FROM temp_problematic_functions;
    RAISE NOTICE '=== FOUND % PROBLEMATIC FUNCTIONS ===', row_count;
    
    FOR func_record IN 
        SELECT * FROM temp_problematic_functions ORDER BY proname
    LOOP
        RAISE NOTICE 'OID: %, Function: %(%)', func_record.oid, func_record.proname, func_record.args;
        RAISE NOTICE '  Schema: %, Kind: %, SecDef: %, Config: %', 
            func_record.schema_name, func_record.prokind, func_record.prosecdef, func_record.current_config;
    END LOOP;
END $$;

-- Step 3: Apply fixes using OID-based approach (most reliable)
DO $$
DECLARE
    func_record RECORD;
    fixed_count INTEGER := 0;
    sql_cmd text;
BEGIN
    FOR func_record IN 
        SELECT * FROM temp_problematic_functions ORDER BY proname
    LOOP
        BEGIN
            -- Method 1: Direct OID-based ALTER (most reliable)
            sql_cmd := format('ALTER FUNCTION %s SET search_path = public', func_record.oid::regprocedure);
            EXECUTE sql_cmd;
            fixed_count := fixed_count + 1;
            RAISE NOTICE '✓ Fixed via OID: %', func_record.proname;
        EXCEPTION
            WHEN OTHERS THEN
                -- Method 2: Try with public, auth
                BEGIN
                    sql_cmd := format('ALTER FUNCTION %s SET search_path = public, auth', func_record.oid::regprocedure);
                    EXECUTE sql_cmd;
                    fixed_count := fixed_count + 1;
                    RAISE NOTICE '✓ Fixed via OID (public,auth): %', func_record.proname;
                EXCEPTION
                    WHEN OTHERS THEN
                        -- Method 3: Manual function signature reconstruction
                        BEGIN
                            sql_cmd := format('ALTER FUNCTION public.%I(%s) SET search_path = public', 
                                            func_record.proname, func_record.args);
                            EXECUTE sql_cmd;
                            fixed_count := fixed_count + 1;
                            RAISE NOTICE '✓ Fixed via manual: %', func_record.proname;
                        EXCEPTION
                            WHEN OTHERS THEN
                                RAISE NOTICE '✗ FAILED ALL METHODS: % - Error: %', func_record.proname, SQLERRM;
                        END;
                END;
        END;
    END LOOP;
    
    RAISE NOTICE '=== FINAL RESULT: Fixed %/% functions ===', fixed_count, (SELECT COUNT(*) FROM temp_problematic_functions);
END $$;

-- Step 4: Clean up temp table
DROP TABLE temp_problematic_functions;

-- Step 5: Apply some known working fixes for common trigger functions
ALTER FUNCTION public.update_asd_sessions_updated_at() SET search_path = public;
ALTER FUNCTION public.update_biomarker_visualization_preferences_updated_at() SET search_path = public;
ALTER FUNCTION public.update_comprehensive_risk_analysis_updated_at() SET search_path = public;
ALTER FUNCTION public.update_metabolic_drift_assessments_updated_at() SET search_path = public;
ALTER FUNCTION public.update_neurovascular_profiles_updated_at() SET search_path = public;
ALTER FUNCTION public.update_frailty_assessments_updated_at() SET search_path = public;
ALTER FUNCTION public.update_burnout_assessments_updated_at() SET search_path = public;
ALTER FUNCTION public.update_remote_health_scans_updated_at() SET search_path = public;
ALTER FUNCTION public.update_ai_risk_score_history_updated_at() SET search_path = public;
ALTER FUNCTION public.calculate_nudge_effectiveness(uuid) SET search_path = public;