-- SECURITY FIX: Remove the incorrect version of is_admin_secure that checks profiles table
-- This function checks the wrong table (profiles) instead of user_roles
DROP FUNCTION IF EXISTS public.is_admin_secure(uuid);

-- Keep only the correct version that checks user_roles table
-- The version with no parameters (uses auth.uid()) is the correct one and should remain

-- Create a new function to check if a user is protected from deletion
-- This replaces hardcoded email checks in the client code
CREATE OR REPLACE FUNCTION public.is_user_protected(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.user_roles 
    WHERE user_id = p_user_id 
    AND role = 'super_user'
    AND protected = true
  );
$$;

-- Add comment explaining the function
COMMENT ON FUNCTION public.is_user_protected(uuid) IS 
'Checks if a user is protected from deletion based on their user_roles.protected flag. Used to prevent deletion of critical system users.';

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.is_user_protected(uuid) TO authenticated;