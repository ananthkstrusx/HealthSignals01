-- FINAL SECURITY DEFINER FUNCTION FIXES
-- Complete the remaining functions

-- Get information about which functions still need fixing
-- These are likely the remaining 17 warnings

-- Apply search_path to any functions that might still be missing it
DO $$
DECLARE
    func_record RECORD;
BEGIN
    -- Fix any remaining functions that are SECURITY DEFINER but missing search_path
    FOR func_record IN 
        SELECT proname, pronamespace::regnamespace as schema_name
        FROM pg_proc 
        WHERE prosecdef = true 
        AND pronamespace = 'public'::regnamespace
        AND NOT EXISTS (
            SELECT 1 FROM pg_proc p2 
            WHERE p2.oid = pg_proc.oid 
            AND p2.proconfig IS NOT NULL 
            AND 'search_path=public,auth' = ANY(p2.proconfig)
        )
    LOOP
        BEGIN
            EXECUTE format('ALTER FUNCTION %I.%I SET search_path = public, auth', 
                          func_record.schema_name, func_record.proname);
            RAISE NOTICE 'Fixed search_path for function: %', func_record.proname;
        EXCEPTION
            WHEN OTHERS THEN
                RAISE NOTICE 'Could not fix function % (might be overloaded): %', func_record.proname, SQLERRM;
        END;
    END LOOP;
END $$;

-- Ensure consistent execution permissions on sensitive functions
REVOKE EXECUTE ON FUNCTION public.create_comprehensive_trial_user(uuid, integer, boolean, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_comprehensive_trial_user(uuid, integer, boolean, integer, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.log_security_event(text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.log_security_event(text, text, text, jsonb) TO authenticated;