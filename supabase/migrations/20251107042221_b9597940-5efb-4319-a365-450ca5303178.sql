-- Add protection mechanism for critical super users
-- Add protected flag to user_roles table
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS protected BOOLEAN DEFAULT FALSE;

-- Mark specific users as protected super users
UPDATE public.user_roles 
SET protected = TRUE
WHERE user_id IN (
  SELECT id FROM auth.users 
  WHERE email IN ('asubramanian@forecura.ai', 'asubramanian@forecura.online')
) AND role = 'super_user';

-- Create function to prevent modification of protected roles
CREATE OR REPLACE FUNCTION public.protect_super_users()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Prevent deletion of protected roles
  IF TG_OP = 'DELETE' THEN
    IF OLD.protected = TRUE THEN
      RAISE EXCEPTION 'Cannot delete protected super user role';
    END IF;
    RETURN OLD;
  END IF;
  
  -- Prevent modification of protected roles
  IF TG_OP = 'UPDATE' THEN
    IF OLD.protected = TRUE AND (NEW.role != OLD.role OR NEW.protected = FALSE) THEN
      RAISE EXCEPTION 'Cannot modify protected super user role';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger to enforce protection
DROP TRIGGER IF EXISTS protect_super_users_trigger ON public.user_roles;
CREATE TRIGGER protect_super_users_trigger
  BEFORE UPDATE OR DELETE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_super_users();

-- Add comment for documentation
COMMENT ON COLUMN public.user_roles.protected IS 'When true, this role cannot be modified or deleted. Used for critical system administrators.';