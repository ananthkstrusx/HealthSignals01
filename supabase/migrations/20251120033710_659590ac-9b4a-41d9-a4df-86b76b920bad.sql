-- SECURITY FIX: Restrict participant_scans access to super_user and org_admin only
-- Remove overly permissive policy that allows all users to view scan results

-- Drop the existing overly permissive policy
DROP POLICY IF EXISTS "Users can view scans for their participants" ON participant_scans;

-- Create new restrictive policy: Only super_user and org_admin can view scans
CREATE POLICY "Super users and org admins can view scans"
ON participant_scans
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = auth.uid()
    AND role IN ('super_user', 'org_admin')
  )
);

-- Update INSERT policy to also require super_user role (scans should only be created by super users)
DROP POLICY IF EXISTS "Users can create scans for their participants" ON participant_scans;

CREATE POLICY "Super users can create scans"
ON participant_scans
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = auth.uid()
    AND role = 'super_user'
  )
);

-- Ensure UPDATE and DELETE policies are also restricted
DROP POLICY IF EXISTS "Users can update their participant scans" ON participant_scans;

CREATE POLICY "Super users can update scans"
ON participant_scans
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = auth.uid()
    AND role = 'super_user'
  )
);

DROP POLICY IF EXISTS "Users can delete their participant scans" ON participant_scans;

CREATE POLICY "Super users can delete scans"
ON participant_scans
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = auth.uid()
    AND role = 'super_user'
  )
);