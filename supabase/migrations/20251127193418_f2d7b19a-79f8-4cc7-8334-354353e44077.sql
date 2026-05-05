-- Fix: Remove obsolete role escalation trigger and function
-- The profiles table no longer has a 'role' column (roles are in user_roles table)
-- This trigger is causing errors: "record 'old' has no field 'role'"

-- Drop the trigger first
DROP TRIGGER IF EXISTS prevent_role_escalation_trigger ON public.profiles;

-- Drop the function
DROP FUNCTION IF EXISTS public.prevent_role_escalation();

-- Note: Role security is now handled by:
-- 1. RLS policies on the user_roles table
-- 2. Security definer functions like has_role() and is_admin_secure()
-- 3. Edge function validation for role assignments