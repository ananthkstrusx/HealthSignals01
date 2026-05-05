
-- Drop overly permissive SELECT policies
DROP POLICY IF EXISTS "Patient admissions viewable by authenticated" ON monitoring_patient_admissions;
DROP POLICY IF EXISTS "Patient devices viewable by authenticated" ON monitoring_patient_devices;
DROP POLICY IF EXISTS "Patient actions viewable by authenticated" ON monitoring_patient_actions;
DROP POLICY IF EXISTS "Medication orders viewable by authenticated" ON monitoring_medication_orders;
DROP POLICY IF EXISTS "Medication administrations viewable by authenticated" ON monitoring_medication_administrations;

-- Scoped policies
CREATE POLICY "Scoped admission read access"
ON monitoring_patient_admissions FOR SELECT TO authenticated
USING (
  patient_id = auth.uid() OR
  EXISTS (
    SELECT 1 FROM monitoring_duty_assignments d
    WHERE d.patient_admission_id = monitoring_patient_admissions.id
    AND d.staff_id = auth.uid()
  ) OR
  public.is_admin_or_super_user() OR
  public.is_medical_staff_secure(auth.uid())
);

CREATE POLICY "Scoped device read access"
ON monitoring_patient_devices FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM monitoring_patient_admissions a
    WHERE a.id = monitoring_patient_devices.patient_admission_id
    AND (a.patient_id = auth.uid() OR
      EXISTS (SELECT 1 FROM monitoring_duty_assignments d WHERE d.patient_admission_id = a.id AND d.staff_id = auth.uid())
      OR public.is_admin_or_super_user() OR public.is_medical_staff_secure(auth.uid()))
  )
);

CREATE POLICY "Scoped action read access"
ON monitoring_patient_actions FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM monitoring_patient_admissions a
    WHERE a.id = monitoring_patient_actions.patient_admission_id
    AND (a.patient_id = auth.uid() OR
      EXISTS (SELECT 1 FROM monitoring_duty_assignments d WHERE d.patient_admission_id = a.id AND d.staff_id = auth.uid())
      OR public.is_admin_or_super_user() OR public.is_medical_staff_secure(auth.uid()))
  )
);

CREATE POLICY "Scoped medication order read access"
ON monitoring_medication_orders FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM monitoring_patient_admissions a
    WHERE a.id = monitoring_medication_orders.patient_admission_id
    AND (a.patient_id = auth.uid() OR
      EXISTS (SELECT 1 FROM monitoring_duty_assignments d WHERE d.patient_admission_id = a.id AND d.staff_id = auth.uid())
      OR public.is_admin_or_super_user() OR public.is_medical_staff_secure(auth.uid()))
  )
);

CREATE POLICY "Scoped medication admin read access"
ON monitoring_medication_administrations FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM monitoring_medication_orders o
    JOIN monitoring_patient_admissions a ON a.id = o.patient_admission_id
    WHERE o.id = monitoring_medication_administrations.order_id
    AND (a.patient_id = auth.uid() OR
      EXISTS (SELECT 1 FROM monitoring_duty_assignments d WHERE d.patient_admission_id = a.id AND d.staff_id = auth.uid())
      OR public.is_admin_or_super_user() OR public.is_medical_staff_secure(auth.uid()))
  )
);

-- Fix forecast_physician_validations
DROP POLICY IF EXISTS "Healthcare providers can view all validations" ON forecast_physician_validations;
CREATE POLICY "Authenticated users can view validations"
ON forecast_physician_validations FOR SELECT TO authenticated
USING (
  patient_id = auth.uid() OR validated_by = auth.uid() OR
  public.is_admin_or_super_user() OR public.is_medical_staff_secure(auth.uid())
);

-- Fix can_access_population_health
CREATE OR REPLACE FUNCTION public.can_access_population_health()
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() AND role IN ('super_user', 'government', 'ngo', 'org_admin')
  );
END;
$$;

-- Revoke password column access
REVOKE SELECT (password) ON public.organization_users FROM anon, authenticated;
