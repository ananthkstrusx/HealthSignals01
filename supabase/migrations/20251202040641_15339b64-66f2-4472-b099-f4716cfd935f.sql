-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Super users can insert organization domains" ON organization_domains;
DROP POLICY IF EXISTS "Super users can update organization domains" ON organization_domains;
DROP POLICY IF EXISTS "Super users can delete organization domains" ON organization_domains;

-- Create new policies that allow both super_user and org_admin to manage domains
CREATE POLICY "Admins can insert organization domains" ON organization_domains
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles p
    JOIN user_roles ur ON ur.user_id = p.id
    WHERE p.id = auth.uid()
    AND p.organization_id = organization_domains.organization_id
    AND ur.role IN ('super_user', 'org_admin')
  )
);

CREATE POLICY "Admins can update organization domains" ON organization_domains
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    JOIN user_roles ur ON ur.user_id = p.id
    WHERE p.id = auth.uid()
    AND p.organization_id = organization_domains.organization_id
    AND ur.role IN ('super_user', 'org_admin')
  )
);

CREATE POLICY "Admins can delete organization domains" ON organization_domains
FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    JOIN user_roles ur ON ur.user_id = p.id
    WHERE p.id = auth.uid()
    AND p.organization_id = organization_domains.organization_id
    AND ur.role IN ('super_user', 'org_admin')
  )
);