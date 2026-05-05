-- Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Rename password column to password_hash for clarity
ALTER TABLE public.organization_users RENAME COLUMN password TO password_hash;

-- Create a trigger to automatically hash passwords on insert/update
CREATE OR REPLACE FUNCTION public.hash_org_user_password()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.password_hash IS NOT NULL 
     AND NEW.password_hash != '***REDACTED***'
     AND LEFT(NEW.password_hash, 4) != '$2a$'
     AND LEFT(NEW.password_hash, 4) != '$2b$' THEN
    NEW.password_hash := crypt(NEW.password_hash, gen_salt('bf'));
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_hash_org_user_password
  BEFORE INSERT OR UPDATE OF password_hash
  ON public.organization_users
  FOR EACH ROW
  EXECUTE FUNCTION public.hash_org_user_password();

-- Drop old self-read policy and create one that still works
DROP POLICY IF EXISTS "Users can view their own organization user data" ON public.organization_users;
CREATE POLICY "Users can view own org data"
ON public.organization_users
FOR SELECT
TO authenticated
USING (
  email = (SELECT auth.email())
  OR public.has_role(auth.uid(), 'admin')
  OR auth.uid() IN (
    SELECT ur.user_id FROM public.user_roles ur
    WHERE ur.role IN ('superuser', 'pa_admin')
  )
);