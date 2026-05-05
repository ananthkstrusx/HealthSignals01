-- ============================================================
-- SECURITY FIX: Privilege Escalation + RLS Always-True + RLS No-Policy + Tenant Isolation
-- ============================================================

-- ============ FIX 1: is_medical_provider_secure() privilege escalation ============
-- Rewrite to query user_roles instead of profiles.role (user-editable)
CREATE OR REPLACE FUNCTION public.is_medical_provider_secure()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('super_user','org_admin','physician','nurse','pa_admin','medical_provider')
  );
$$;

-- ============ FIX 2: is_admin_in_organization() privilege escalation ============
-- Rewrite to query user_roles instead of profiles.role
CREATE OR REPLACE FUNCTION public.is_admin_in_organization(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;
  
  IF auth.uid() != p_user_id AND NOT public.is_admin_secure() THEN
    RETURN false;
  END IF;
  
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = p_user_id
    AND role IN ('super_user', 'org_admin')
  );
END;
$$;

-- ============ FIX 3: patient_notifications INSERT always-true ============
DROP POLICY IF EXISTS "Service can insert notifications" ON patient_notifications;
CREATE POLICY "Users can insert own notifications"
  ON patient_notifications FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- ============ FIX 4: screening_alerts tenant isolation ============
ALTER TABLE screening_alerts ADD COLUMN IF NOT EXISTS organization_id UUID;

-- Backfill existing rows
UPDATE screening_alerts sa
SET organization_id = p.organization_id
FROM profiles p
WHERE sa.user_id = p.id
AND sa.organization_id IS NULL
AND p.organization_id IS NOT NULL;

-- Trigger to auto-populate organization_id on INSERT
CREATE OR REPLACE FUNCTION public.set_screening_alert_org_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.organization_id IS NULL THEN
    SELECT organization_id INTO NEW.organization_id
    FROM public.profiles
    WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_screening_alert_org_id ON screening_alerts;
CREATE TRIGGER trg_set_screening_alert_org_id
  BEFORE INSERT ON screening_alerts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_screening_alert_org_id();

-- Update screening_alerts RLS to enforce tenant scoping for medical staff
DROP POLICY IF EXISTS "Users can view own screening_alerts" ON screening_alerts;
DROP POLICY IF EXISTS "Users can update own screening_alerts" ON screening_alerts;

CREATE POLICY "Users can view own screening_alerts"
  ON screening_alerts FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id 
    OR (
      public.is_medical_staff_secure(auth.uid()) 
      AND organization_id = (SELECT organization_id FROM profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Users can update own screening_alerts"
  ON screening_alerts FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id 
    OR (
      public.is_medical_staff_secure(auth.uid()) 
      AND organization_id = (SELECT organization_id FROM profiles WHERE id = auth.uid())
    )
  );

-- ============ FIX 5: RLS-enabled-no-policy tables ============

-- monitoring_digital_twin_snapshots (has patient_id)
CREATE POLICY "Owner can view own digital_twin_snapshots"
  ON monitoring_digital_twin_snapshots FOR SELECT TO authenticated
  USING (auth.uid() = patient_id OR public.is_medical_staff_secure(auth.uid()));
CREATE POLICY "Owner can insert own digital_twin_snapshots"
  ON monitoring_digital_twin_snapshots FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = patient_id);

-- monitoring_fusion_results (has patient_id)
CREATE POLICY "Owner can view own fusion_results"
  ON monitoring_fusion_results FOR SELECT TO authenticated
  USING (auth.uid() = patient_id OR public.is_medical_staff_secure(auth.uid()));
CREATE POLICY "Owner can insert own fusion_results"
  ON monitoring_fusion_results FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = patient_id);

-- monitoring_insight_moments (has patient_id)
CREATE POLICY "Owner can view own insight_moments"
  ON monitoring_insight_moments FOR SELECT TO authenticated
  USING (auth.uid() = patient_id OR public.is_medical_staff_secure(auth.uid()));
CREATE POLICY "Owner can insert own insight_moments"
  ON monitoring_insight_moments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = patient_id);

-- monitoring_stability_index (has patient_id)
CREATE POLICY "Owner can view own stability_index"
  ON monitoring_stability_index FOR SELECT TO authenticated
  USING (auth.uid() = patient_id OR public.is_medical_staff_secure(auth.uid()));
CREATE POLICY "Owner can insert own stability_index"
  ON monitoring_stability_index FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = patient_id);

-- senior_health_documents (has senior_id)
CREATE POLICY "Owner can view own senior_health_documents"
  ON senior_health_documents FOR SELECT TO authenticated
  USING (auth.uid() = senior_id OR public.is_medical_staff_secure(auth.uid()));
CREATE POLICY "Owner can insert own senior_health_documents"
  ON senior_health_documents FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = senior_id);

-- senior_profiles_extended (has senior_id)
CREATE POLICY "Owner can view own senior_profiles_extended"
  ON senior_profiles_extended FOR SELECT TO authenticated
  USING (auth.uid() = senior_id OR public.is_medical_staff_secure(auth.uid()));
CREATE POLICY "Owner can insert own senior_profiles_extended"
  ON senior_profiles_extended FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = senior_id);

-- monitoring_alert_escalations (no user column — medical staff only)
CREATE POLICY "Medical staff can view alert_escalations"
  ON monitoring_alert_escalations FOR SELECT TO authenticated
  USING (public.is_medical_staff_secure(auth.uid()));
CREATE POLICY "Medical staff can insert alert_escalations"
  ON monitoring_alert_escalations FOR INSERT TO authenticated
  WITH CHECK (public.is_medical_staff_secure(auth.uid()));

-- monitoring_device_health (no user column — medical staff only)
CREATE POLICY "Medical staff can view device_health"
  ON monitoring_device_health FOR SELECT TO authenticated
  USING (public.is_medical_staff_secure(auth.uid()));
CREATE POLICY "Medical staff can insert device_health"
  ON monitoring_device_health FOR INSERT TO authenticated
  WITH CHECK (public.is_medical_staff_secure(auth.uid()));