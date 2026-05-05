-- IDENTIFY AND FIX THE FINAL 10 FUNCTION WARNINGS
-- Let's get the exact list and fix them systematically

-- First, get detailed information about the remaining problematic functions
DO $$
DECLARE
    func_record RECORD;
    fixed_count INTEGER := 0;
    total_count INTEGER := 0;
BEGIN
    RAISE NOTICE '=== ANALYZING REMAINING PROBLEMATIC FUNCTIONS ===';
    
    -- List all SECURITY DEFINER functions without search_path
    FOR func_record IN 
        SELECT 
            p.proname,
            pg_get_function_identity_arguments(p.oid) as args,
            p.prokind,
            p.oid,
            n.nspname as schema_name,
            pg_get_functiondef(p.oid) as function_def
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
        )
        ORDER BY p.proname
    LOOP
        total_count := total_count + 1;
        RAISE NOTICE 'Function %: %.%(%)', total_count, func_record.schema_name, func_record.proname, func_record.args;
        
        -- Try multiple approaches to fix each function
        BEGIN
            -- Approach 1: Standard search_path fix
            EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public, auth', 
                          func_record.schema_name, func_record.proname, func_record.args);
            fixed_count := fixed_count + 1;
            RAISE NOTICE '✓ Fixed with public,auth: %', func_record.proname;
        EXCEPTION
            WHEN OTHERS THEN
                -- Approach 2: Try with just public
                BEGIN
                    EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public', 
                                  func_record.schema_name, func_record.proname, func_record.args);
                    fixed_count := fixed_count + 1;
                    RAISE NOTICE '✓ Fixed with public only: %', func_record.proname;
                EXCEPTION
                    WHEN OTHERS THEN
                        -- Approach 3: Try without schema qualification
                        BEGIN
                            EXECUTE format('ALTER FUNCTION %I(%s) SET search_path = public, auth', 
                                          func_record.proname, func_record.args);
                            fixed_count := fixed_count + 1;
                            RAISE NOTICE '✓ Fixed without schema: %', func_record.proname;
                        EXCEPTION
                            WHEN OTHERS THEN
                                RAISE NOTICE '✗ Could not fix %: %', func_record.proname, SQLERRM;
                        END;
                END;
        END;
    END LOOP;
    
    RAISE NOTICE '=== SUMMARY ===';
    RAISE NOTICE 'Total problematic functions found: %', total_count;
    RAISE NOTICE 'Successfully fixed: %', fixed_count;
    RAISE NOTICE 'Still problematic: %', total_count - fixed_count;
END $$;

-- Fix specific known trigger functions with proper search_path
DO $$
DECLARE
    trigger_functions text[] := ARRAY[
        'update_updated_at_column',
        'set_updated_at', 
        'update_profiles_updated_at',
        'update_asd_sessions_updated_at',
        'update_ai_biomarker_readings_updated_at',
        'check_and_expire_consents',
        'update_biomarker_visualization_preferences_updated_at',
        'update_comprehensive_risk_analysis_updated_at',
        'update_metabolic_drift_assessments_updated_at',
        'update_neurovascular_profiles_updated_at'
    ];
    func_name text;
BEGIN
    FOREACH func_name IN ARRAY trigger_functions
    LOOP
        BEGIN
            -- Check if function exists first
            PERFORM 1 FROM pg_proc p 
            JOIN pg_namespace n ON p.pronamespace = n.oid 
            WHERE p.proname = func_name AND n.nspname = 'public';
            
            IF FOUND THEN
                EXECUTE format('ALTER FUNCTION public.%I() SET search_path = public', func_name);
                RAISE NOTICE 'Fixed trigger function: %', func_name;
            END IF;
        EXCEPTION
            WHEN OTHERS THEN
                RAISE NOTICE 'Could not fix trigger function %: %', func_name, SQLERRM;
        END;
    END LOOP;
END $$;