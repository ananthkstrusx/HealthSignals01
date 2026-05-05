-- SECURITY FIX: Add search_path protection to apply_approved_role_change function
-- This prevents search path manipulation attacks in the role approval workflow

CREATE OR REPLACE FUNCTION apply_approved_role_change()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status = 'pending' THEN
    -- Explicitly qualify table names with public schema
    IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = NEW.user_id) THEN
      UPDATE public.user_roles SET role = NEW.requested_role WHERE user_id = NEW.user_id;
    ELSE
      INSERT INTO public.user_roles (user_id, role) VALUES (NEW.user_id, NEW.requested_role);
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public;  -- SECURITY: Prevent search path manipulation