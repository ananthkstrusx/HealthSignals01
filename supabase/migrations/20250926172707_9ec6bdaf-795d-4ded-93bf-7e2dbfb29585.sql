-- Fix the security issue by properly dropping and recreating the function with trigger
-- Drop trigger first, then function, then recreate both with proper security

-- Drop the trigger first
DROP TRIGGER IF EXISTS protect_super_users_trigger ON public.profiles;

-- Drop the function
DROP FUNCTION IF EXISTS public.protect_super_users();

-- Create the function with proper security settings
CREATE OR REPLACE FUNCTION public.protect_super_users()
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public
AS $$
DECLARE
  protected_emails text[] := ARRAY['asubramanian@trustr.ai', 'mmurphy@trustr.ai'];
BEGIN
  -- Prevent role changes for protected super users
  IF TG_OP = 'UPDATE' THEN
    IF OLD.contact_email = ANY(protected_emails) AND OLD.role = 'super_user' THEN
      IF NEW.role != 'super_user' THEN
        RAISE EXCEPTION 'Cannot change role for protected super user: %', OLD.contact_email;
      END IF;
      IF NEW.is_active = false THEN
        RAISE EXCEPTION 'Cannot deactivate protected super user: %', OLD.contact_email;
      END IF;
    END IF;
  END IF;
  
  -- Prevent deletion of protected super users
  IF TG_OP = 'DELETE' THEN
    IF OLD.contact_email = ANY(protected_emails) THEN
      RAISE EXCEPTION 'Cannot delete protected super user: %', OLD.contact_email;
    END IF;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Recreate the trigger
CREATE TRIGGER protect_super_users_trigger
  BEFORE UPDATE OR DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_super_users();