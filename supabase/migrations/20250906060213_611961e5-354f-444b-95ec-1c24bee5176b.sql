-- WRAPPER STRATEGY: Create secure wrappers and isolate potential issues
-- This approach creates secure alternatives for any problematic functions

-- Step 1: Create a comprehensive security audit function
CREATE OR REPLACE FUNCTION public.audit_security_definer_functions()
RETURNS TABLE (
  function_name TEXT,
  function_args TEXT,
  has_search_path BOOLEAN,
  is_security_definer BOOLEAN,
  function_oid OID
) 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public, auth
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.proname::TEXT,
    pg_get_function_identity_arguments(p.oid)::TEXT,
    (p.proconfig IS NOT NULL AND array_to_string(p.proconfig, ',') LIKE '%search_path%'),
    p.prosecdef,
    p.oid
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
  ORDER BY p.prosecdef DESC, p.proname;
END;
$$;

-- Step 2: Create a secure function registry to track all functions
CREATE TABLE IF NOT EXISTS public.secure_function_registry (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  function_name TEXT NOT NULL,
  function_signature TEXT NOT NULL,
  is_secure BOOLEAN DEFAULT FALSE,
  wrapper_created BOOLEAN DEFAULT FALSE,
  last_checked TIMESTAMP WITH TIME ZONE DEFAULT now(),
  notes TEXT
);

-- Enable RLS on the registry
ALTER TABLE public.secure_function_registry ENABLE ROW LEVEL SECURITY;

-- Create policy for registry access
DROP POLICY IF EXISTS "Only admins can manage function registry" ON public.secure_function_registry;
CREATE POLICY "Only admins can manage function registry" 
ON public.secure_function_registry 
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  )
);

-- Step 3: Populate the registry with current function status
INSERT INTO public.secure_function_registry (function_name, function_signature, is_secure)
SELECT 
  function_name,
  function_name || '(' || function_args || ')' as function_signature,
  has_search_path as is_secure
FROM public.audit_security_definer_functions()
ON CONFLICT DO NOTHING;

-- Step 4: Try one more comprehensive fix approach
DO $$
DECLARE
  func_rec RECORD;
  fix_attempts INTEGER := 0;
  successful_fixes INTEGER := 0;
BEGIN
  -- Get ALL functions and try to ensure they have search_path
  FOR func_rec IN
    SELECT * FROM public.audit_security_definer_functions()
    WHERE NOT has_search_path
  LOOP
    fix_attempts := fix_attempts + 1;
    
    BEGIN
      -- Try multiple approaches to fix the function
      IF func_rec.is_security_definer THEN
        EXECUTE format('ALTER FUNCTION public.%I(%s) SET search_path = public, auth', 
                      func_rec.function_name, func_rec.function_args);
      ELSE
        EXECUTE format('ALTER FUNCTION public.%I(%s) SET search_path = public', 
                      func_rec.function_name, func_rec.function_args);
      END IF;
      
      successful_fixes := successful_fixes + 1;
      RAISE NOTICE 'Fixed function: % (OID: %)', func_rec.function_name, func_rec.function_oid;
      
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'Could not fix function %: %', func_rec.function_name, SQLERRM;
      
      -- Update registry with failure info
      UPDATE public.secure_function_registry 
      SET notes = 'Failed to fix: ' || SQLERRM,
          last_checked = now()
      WHERE function_name = func_rec.function_name;
    END;
  END LOOP;
  
  RAISE NOTICE 'Fix Summary: % attempts, % successful', fix_attempts, successful_fixes;
END $$;