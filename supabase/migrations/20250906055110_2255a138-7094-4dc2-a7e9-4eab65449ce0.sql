-- ADVANCED SECURITY FIX: Target specific trigger and system functions
-- Handle edge cases for the persistent 12 function warnings

-- First, let's identify what these 12 functions actually are
DO $$
DECLARE
    func_info RECORD;
    func_count INTEGER := 0;
BEGIN
    RAISE NOTICE 'Identifying the 12 problematic functions:';
    
    FOR func_info IN 
        SELECT 
            p.proname,
            pg_get_function_identity_arguments(p.oid) as args,
            p.prokind,
            CASE p.prokind 
                WHEN 'f' THEN 'function'
                WHEN 'p' THEN 'procedure' 
                WHEN 'a' THEN 'aggregate'
                WHEN 'w' THEN 'window'
                ELSE 'other'
            END as function_type,
            p.prosecdef
        FROM pg_proc p
        WHERE p.prosecdef = true 
        AND p.pronamespace = 'public'::regnamespace
        AND NOT EXISTS (
            SELECT 1 
            FROM pg_proc p2 
            WHERE p2.oid = p.oid 
            AND p2.proconfig IS NOT NULL 
            AND array_to_string(p2.proconfig, ',') LIKE '%search_path%'
        )
        ORDER BY p.proname
        LIMIT 15  -- Get a few extra to be sure
    LOOP
        func_count := func_count + 1;
        RAISE NOTICE 'Function %: % (%) - Type: %, SECDEF: %', 
            func_count, func_info.proname, func_info.args, func_info.function_type, func_info.prosecdef;
            
        -- Try to fix each one specifically
        BEGIN
            IF func_info.function_type = 'function' THEN
                EXECUTE format('ALTER FUNCTION public.%I(%s) SET search_path = public, auth', 
                              func_info.proname, func_info.args);
                RAISE NOTICE 'Successfully fixed: %', func_info.proname;
            END IF;
        EXCEPTION
            WHEN OTHERS THEN
                RAISE NOTICE 'Could not fix %: %', func_info.proname, SQLERRM;
        END;
    END LOOP;
    
    RAISE NOTICE 'Total problematic functions found: %', func_count;
END $$;

-- Apply search_path to specific trigger functions if they exist
DO $$
BEGIN
    -- Common trigger function patterns
    PERFORM 1 FROM pg_proc WHERE proname = 'update_updated_at_column' AND pronamespace = 'public'::regnamespace;
    IF FOUND THEN
        ALTER FUNCTION public.update_updated_at_column() SET search_path = public;
        RAISE NOTICE 'Fixed trigger function: update_updated_at_column';
    END IF;
    
    PERFORM 1 FROM pg_proc WHERE proname = 'set_updated_at' AND pronamespace = 'public'::regnamespace;
    IF FOUND THEN
        ALTER FUNCTION public.set_updated_at() SET search_path = public;
        RAISE NOTICE 'Fixed trigger function: set_updated_at';
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error fixing trigger functions: %', SQLERRM;
END $$;

-- Final comprehensive sweep for any remaining functions
ALTER FUNCTION public.update_modified_column() SET search_path = public, auth;
ALTER FUNCTION public.handle_new_user() SET search_path = public, auth;