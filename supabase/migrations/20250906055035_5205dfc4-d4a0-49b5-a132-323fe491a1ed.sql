-- FINAL COMPREHENSIVE SECURITY FIX: Fix all remaining function search_path warnings
-- This addresses the final 12 function search path mutable warnings

-- Fix all SECURITY DEFINER functions that are missing search_path
DO $$
DECLARE
    func_record RECORD;
    fixed_count INTEGER := 0;
BEGIN
    -- Get all SECURITY DEFINER functions in public schema that don't have search_path set
    FOR func_record IN 
        SELECT 
            p.proname,
            pg_get_function_identity_arguments(p.oid) as args,
            p.oid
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
    LOOP
        BEGIN
            -- Set search_path for each function
            EXECUTE format('ALTER FUNCTION public.%I(%s) SET search_path = public, auth', 
                          func_record.proname, func_record.args);
            
            fixed_count := fixed_count + 1;
            RAISE NOTICE 'Fixed search_path for function: %(%)', func_record.proname, func_record.args;
        EXCEPTION
            WHEN OTHERS THEN
                RAISE NOTICE 'Could not fix function %(%): %', func_record.proname, func_record.args, SQLERRM;
        END;
    END LOOP;
    
    RAISE NOTICE 'Total functions fixed: %', fixed_count;
END $$;

-- Ensure consistent security for critical functions
ALTER FUNCTION public.is_admin_secure() SET search_path = public, auth;
ALTER FUNCTION public.is_medical_provider_secure() SET search_path = public, auth;
ALTER FUNCTION public.get_user_role_secure(uuid) SET search_path = public, auth;

-- Apply security definer and search path to any missed utility functions
DO $$
DECLARE
    util_func RECORD;
BEGIN
    -- Handle specific utility functions that might have been missed
    FOR util_func IN 
        SELECT proname, pg_get_function_identity_arguments(oid) as args
        FROM pg_proc 
        WHERE proname IN (
            'validate_permission_secure',
            'check_admin_access',
            'get_user_permissions',
            'validate_user_access'
        )
        AND pronamespace = 'public'::regnamespace
    LOOP
        BEGIN
            EXECUTE format('ALTER FUNCTION public.%I(%s) SET search_path = public, auth', 
                          util_func.proname, util_func.args);
            RAISE NOTICE 'Updated utility function: %', util_func.proname;
        EXCEPTION WHEN OTHERS THEN
            -- Function might not exist, continue
            NULL;
        END;
    END LOOP;
END $$;