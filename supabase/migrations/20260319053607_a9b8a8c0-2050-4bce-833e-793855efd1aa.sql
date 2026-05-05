
-- 1. Drop insecure blanket RLS policies
DROP POLICY IF EXISTS "Allow read access for authenticated users" ON public.organization_users;
DROP POLICY IF EXISTS "Allow insert access for authenticated users" ON public.organization_users;
DROP POLICY IF EXISTS "Allow update access for authenticated users" ON public.organization_users;

-- 2. Null out any plaintext passwords stored in the table
UPDATE public.organization_users SET password = '***REDACTED***' WHERE password IS NOT NULL AND password != '***REDACTED***';

-- 3. Create admin-only INSERT policy
CREATE POLICY "Admins can insert organization users"
ON public.organization_users
FOR INSERT
TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR auth.uid() IN (
    SELECT ur.user_id FROM public.user_roles ur
    WHERE ur.role IN ('superuser', 'pa_admin')
  )
);

-- 4. Create admin-only UPDATE policy
CREATE POLICY "Admins can update organization users"
ON public.organization_users
FOR UPDATE
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR auth.uid() IN (
    SELECT ur.user_id FROM public.user_roles ur
    WHERE ur.role IN ('superuser', 'pa_admin')
  )
);

-- 5. Create admin-only DELETE policy
CREATE POLICY "Admins can delete organization users"
ON public.organization_users
FOR DELETE
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR auth.uid() IN (
    SELECT ur.user_id FROM public.user_roles ur
    WHERE ur.role IN ('superuser', 'pa_admin')
  )
);
