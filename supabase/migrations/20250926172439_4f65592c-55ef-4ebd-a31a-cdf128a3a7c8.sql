-- Ensure Marta Murphy exists as a super_user and cannot be changed
-- This migration will set up the required user and role using correct column names

-- First, let's create or update Marta Murphy's profile if it exists
INSERT INTO public.profiles (
  id, 
  contact_email, 
  first_name, 
  last_name, 
  role, 
  is_active,
  created_at,
  updated_at
) VALUES (
  '852cdb41-64f0-41aa-b1f6-5dab1709a772'::uuid, -- This should be Marta's actual user ID from auth.users
  'mmurphy@trustr.ai',
  'Marta',
  'Murphy', 
  'super_user',
  true,
  now(),
  now()
) ON CONFLICT (id) DO UPDATE SET
  contact_email = EXCLUDED.contact_email,
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  role = 'super_user',
  is_active = true,
  updated_at = now();

-- Create a function to prevent role changes for protected super users
CREATE OR REPLACE FUNCTION public.protect_super_users()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create the trigger to protect super users
DROP TRIGGER IF EXISTS protect_super_users_trigger ON public.profiles;
CREATE TRIGGER protect_super_users_trigger
  BEFORE UPDATE OR DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_super_users();