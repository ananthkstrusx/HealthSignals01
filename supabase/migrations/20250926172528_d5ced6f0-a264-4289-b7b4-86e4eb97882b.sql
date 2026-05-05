-- Fix security warning: Set proper search_path for protect_super_users function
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