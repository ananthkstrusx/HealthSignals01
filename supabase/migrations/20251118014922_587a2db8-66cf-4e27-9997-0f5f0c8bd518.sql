-- SECURITY FIX: Final RLS policy migration - 10 policies across 5 tables
-- Replace profiles.role checks with secure has_role() function calls

-- ============================================================================
-- 1. team_performance_metrics
-- ============================================================================
DROP POLICY IF EXISTS "Admin users can manage team metrics" ON team_performance_metrics;

CREATE POLICY "Admin users can manage team metrics"
ON team_performance_metrics
FOR ALL
USING (
  has_role(auth.uid(), 'super_user') OR 
  has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- 2. team_rewards
-- ============================================================================
DROP POLICY IF EXISTS "Admins can manage all rewards" ON team_rewards;

CREATE POLICY "Admins can manage all rewards"
ON team_rewards
FOR ALL
USING (
  has_role(auth.uid(), 'super_user') OR 
  has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- 3. threshold_alerts (2 policies)
-- ============================================================================
DROP POLICY IF EXISTS "Medical staff can acknowledge alerts" ON threshold_alerts;
DROP POLICY IF EXISTS "Medical staff can view alerts" ON threshold_alerts;

CREATE POLICY "Medical staff can acknowledge alerts"
ON threshold_alerts
FOR UPDATE
USING (
  has_role(auth.uid(), 'physician') OR
  has_role(auth.uid(), 'nurse') OR
  has_role(auth.uid(), 'super_user') OR
  has_role(auth.uid(), 'org_admin')
);

CREATE POLICY "Medical staff can view alerts"
ON threshold_alerts
FOR SELECT
USING (
  has_role(auth.uid(), 'physician') OR
  has_role(auth.uid(), 'nurse') OR
  has_role(auth.uid(), 'super_user') OR
  has_role(auth.uid(), 'org_admin') OR
  user_id = auth.uid()
);

-- ============================================================================
-- 4. trial_patient_settings (2 policies)
-- ============================================================================
DROP POLICY IF EXISTS "Admins can manage trial patient settings" ON trial_patient_settings;
DROP POLICY IF EXISTS "Admins can manage trial settings" ON trial_patient_settings;

CREATE POLICY "Admins can manage trial patient settings"
ON trial_patient_settings
FOR ALL
USING (
  has_role(auth.uid(), 'super_user') OR 
  has_role(auth.uid(), 'org_admin')
);

CREATE POLICY "Admins can manage trial settings"
ON trial_patient_settings
FOR ALL
USING (
  has_role(auth.uid(), 'super_user') OR 
  has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- 5. trial_tab_permissions
-- ============================================================================
DROP POLICY IF EXISTS "Admins can manage trial tab permissions" ON trial_tab_permissions;

CREATE POLICY "Admins can manage trial tab permissions"
ON trial_tab_permissions
FOR ALL
USING (
  has_role(auth.uid(), 'super_user') OR 
  has_role(auth.uid(), 'org_admin')
);

-- ============================================================================
-- 6. trial_user_permissions (3 policies)
-- ============================================================================
DROP POLICY IF EXISTS "Admins can delete trial user permissions" ON trial_user_permissions;
DROP POLICY IF EXISTS "Admins can update trial user permissions" ON trial_user_permissions;
DROP POLICY IF EXISTS "Admins can view trial user permissions" ON trial_user_permissions;

CREATE POLICY "Admins can delete trial user permissions"
ON trial_user_permissions
FOR DELETE
USING (
  has_role(auth.uid(), 'super_user') OR 
  has_role(auth.uid(), 'org_admin')
);

CREATE POLICY "Admins can update trial user permissions"
ON trial_user_permissions
FOR UPDATE
USING (
  has_role(auth.uid(), 'super_user') OR 
  has_role(auth.uid(), 'org_admin')
);

CREATE POLICY "Admins can view trial user permissions"
ON trial_user_permissions
FOR SELECT
USING (
  has_role(auth.uid(), 'super_user') OR 
  has_role(auth.uid(), 'org_admin')
);