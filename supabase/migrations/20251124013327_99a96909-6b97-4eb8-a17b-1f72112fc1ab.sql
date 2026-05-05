-- Fix prevent_role_escalation trigger to allow service_role operations
-- This is needed so the create_user edge function can create profiles for users

CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
BEGIN
  -- Allow system operations (migrations, service_role from edge functions)
  IF auth.uid() IS NULL OR 
     COALESCE(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role' = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Allow admins to change any field
  IF public.is_admin_user() THEN
    RETURN NEW;
  END IF;
  
  -- Prevent non-admin users from changing role
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    RAISE EXCEPTION 'Access denied: Cannot modify role without admin privileges';
  END IF;
  
  -- Prevent non-admin users from changing organization
  IF OLD.organization_id IS DISTINCT FROM NEW.organization_id THEN
    RAISE EXCEPTION 'Access denied: Cannot modify organization without admin privileges';
  END IF;
  
  IF OLD.medical_id IS DISTINCT FROM NEW.medical_id THEN
    RAISE EXCEPTION 'Access denied: Cannot modify medical ID without admin privileges';
  END IF;
  
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.prevent_role_escalation() IS 'Prevents unauthorized role escalation while allowing service_role edge functions to create users';