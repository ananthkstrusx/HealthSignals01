-- FINAL SECURITY FIX: Address remaining function warnings
-- These might be overloaded functions that need individual handling

-- Fix the specific overloaded functions manually
ALTER FUNCTION public.extend_trial_period(uuid) SET search_path = public, auth;

-- Special case functions that might have parameters
DO $$
DECLARE
    rec RECORD;
BEGIN
    -- Handle any remaining problematic functions
    FOR rec IN 
        SELECT 
            p.proname,
            p.oid,
            pg_get_function_identity_arguments(p.oid) as args
        FROM pg_proc p
        WHERE p.prosecdef = true
          AND p.pronamespace = 'public'::regnamespace
          AND p.proname IN (
            'extend_trial_period',
            'is_medical_provider_secure', 
            'validate_admin_access',
            'validate_role',
            'validateRole'
          )
    LOOP
        BEGIN
            EXECUTE format('ALTER FUNCTION public.%I(%s) SET search_path = public, auth', 
                          rec.proname, rec.args);
            RAISE NOTICE 'Fixed function: %(%)', rec.proname, rec.args;
        EXCEPTION
            WHEN OTHERS THEN
                RAISE NOTICE 'Could not fix function %(%): %', rec.proname, rec.args, SQLERRM;
        END;
    END LOOP;
END $$;

-- Ensure JWT requirement for edge functions in config.toml
-- This will be applied by updating the config file separately