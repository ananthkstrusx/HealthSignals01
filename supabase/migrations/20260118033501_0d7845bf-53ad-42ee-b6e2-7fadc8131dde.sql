-- ============================================================
-- Fix Overly Permissive RLS Policies
-- Addresses 18 policies flagged by Supabase linter
-- HIPAA/PDPA compliant access controls
-- ============================================================

-- 1. ai_summary_data_sources - System table, restrict to admin/service role
DROP POLICY IF EXISTS "System can manage summary data sources" ON public.ai_summary_data_sources;
CREATE POLICY "Admin users can manage summary data sources" 
ON public.ai_summary_data_sources FOR ALL 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser')
));

-- 2. circadian_pytorch_models - System ML models, restrict to admin
DROP POLICY IF EXISTS "System can manage PyTorch models" ON public.circadian_pytorch_models;
CREATE POLICY "Admin users can manage PyTorch models" 
ON public.circadian_pytorch_models FOR ALL 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'ml_researcher')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'ml_researcher')
));

-- Add read-only policy for authenticated users (needed for model inference)
CREATE POLICY "Authenticated users can read PyTorch models" 
ON public.circadian_pytorch_models FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- 3. circadian_synthetic_training_data - Training data, restrict to admin/ML
DROP POLICY IF EXISTS "System can manage synthetic training data" ON public.circadian_synthetic_training_data;
CREATE POLICY "Admin users can manage synthetic training data" 
ON public.circadian_synthetic_training_data FOR ALL 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'ml_researcher')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'ml_researcher')
));

-- 4. monitoring_care_tasks - Healthcare staff with role check
DROP POLICY IF EXISTS "Care tasks manageable by authenticated" ON public.monitoring_care_tasks;
DROP POLICY IF EXISTS "Care tasks viewable by authenticated" ON public.monitoring_care_tasks;
CREATE POLICY "Healthcare staff can manage care tasks" 
ON public.monitoring_care_tasks FOR ALL 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'medical_provider', 'pa_admin')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'medical_provider', 'pa_admin')
));

-- 5. monitoring_clinical_notes - Healthcare staff with role check
DROP POLICY IF EXISTS "Clinical notes manageable by authenticated" ON public.monitoring_clinical_notes;
DROP POLICY IF EXISTS "Clinical notes viewable by authenticated" ON public.monitoring_clinical_notes;
CREATE POLICY "Healthcare staff can manage clinical notes" 
ON public.monitoring_clinical_notes FOR ALL 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'medical_provider')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'medical_provider')
));

-- 6. monitoring_duty_assignments - Healthcare staff with role check
DROP POLICY IF EXISTS "Duty assignments manageable by authenticated" ON public.monitoring_duty_assignments;
DROP POLICY IF EXISTS "Duty assignments viewable by authenticated" ON public.monitoring_duty_assignments;
CREATE POLICY "Healthcare staff can manage duty assignments" 
ON public.monitoring_duty_assignments FOR ALL 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'pa_admin')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'pa_admin')
));

-- 7. monitoring_medication_administrations - Healthcare staff with role check
DROP POLICY IF EXISTS "Medication administrations manageable by authenticated" ON public.monitoring_medication_administrations;
CREATE POLICY "Healthcare staff can manage medication administrations" 
ON public.monitoring_medication_administrations FOR ALL 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'medical_provider')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'medical_provider')
));

-- 8. monitoring_medication_orders - Healthcare staff with role check
DROP POLICY IF EXISTS "Medication orders manageable by authenticated" ON public.monitoring_medication_orders;
CREATE POLICY "Healthcare staff can manage medication orders" 
ON public.monitoring_medication_orders FOR ALL 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'medical_provider')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'medical_provider')
));

-- 9. monitoring_patient_actions - Healthcare staff with role check
DROP POLICY IF EXISTS "Patient actions manageable by authenticated" ON public.monitoring_patient_actions;
CREATE POLICY "Healthcare staff can manage patient actions" 
ON public.monitoring_patient_actions FOR ALL 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'medical_provider', 'pa_admin')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'medical_provider', 'pa_admin')
));

-- 10. monitoring_patient_admissions - Healthcare staff with role check
DROP POLICY IF EXISTS "Patient admissions manageable by authenticated" ON public.monitoring_patient_admissions;
CREATE POLICY "Healthcare staff can manage patient admissions" 
ON public.monitoring_patient_admissions FOR ALL 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'medical_provider', 'pa_admin')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'medical_provider', 'pa_admin')
));

-- 11. monitoring_patient_devices - Healthcare staff with role check
DROP POLICY IF EXISTS "Patient devices manageable by authenticated" ON public.monitoring_patient_devices;
CREATE POLICY "Healthcare staff can manage patient devices" 
ON public.monitoring_patient_devices FOR ALL 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'medical_provider', 'pa_admin')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'medical_provider', 'pa_admin')
));

-- 12. password_history - Restrict to user's own history
DROP POLICY IF EXISTS "Service role can manage password history" ON public.password_history;
CREATE POLICY "Users can view own password history" 
ON public.password_history FOR SELECT 
USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own password history" 
ON public.password_history FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- 13. password_reset_requests - Add email validation (correct column: user_email)
DROP POLICY IF EXISTS "Anyone can create password reset requests" ON public.password_reset_requests;
CREATE POLICY "Anyone can create password reset requests with validation" 
ON public.password_reset_requests FOR INSERT 
WITH CHECK (
  -- Email must be provided and valid length
  user_email IS NOT NULL 
  AND LENGTH(TRIM(user_email)) >= 5
  AND LENGTH(TRIM(user_email)) <= 255
);

-- 14. personalized_motivational_delivery - User-owned data
DROP POLICY IF EXISTS "System can manage motivational delivery" ON public.personalized_motivational_delivery;
CREATE POLICY "Users can manage own motivational delivery" 
ON public.personalized_motivational_delivery FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 15. sla_tracking - Admin only for SLA management
DROP POLICY IF EXISTS "System can manage SLA tracking" ON public.sla_tracking;
CREATE POLICY "Admin users can manage SLA tracking" 
ON public.sla_tracking FOR ALL 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser')
));

-- Add read policy for healthcare staff to view SLAs
CREATE POLICY "Healthcare staff can view SLA tracking" 
ON public.sla_tracking FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser', 'physician', 'nurse', 'medical_provider', 'pa_admin')
));

-- 16. user_progress_tracking - User-owned data
DROP POLICY IF EXISTS "System can manage progress tracking" ON public.user_progress_tracking;
CREATE POLICY "Users can manage own progress tracking" 
ON public.user_progress_tracking FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 17. vbse_device_signal_profiles - Read for authenticated, write for admin
DROP POLICY IF EXISTS "Device profiles accessible to all" ON public.vbse_device_signal_profiles;
CREATE POLICY "Authenticated users can read device signal profiles" 
ON public.vbse_device_signal_profiles FOR SELECT 
USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admin users can insert device signal profiles" 
ON public.vbse_device_signal_profiles FOR INSERT 
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser')
));
CREATE POLICY "Admin users can update device signal profiles" 
ON public.vbse_device_signal_profiles FOR UPDATE 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser')
));
CREATE POLICY "Admin users can delete device signal profiles" 
ON public.vbse_device_signal_profiles FOR DELETE 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser')
));

-- 18. vfse_camera_profiles - Read for authenticated, write for admin
DROP POLICY IF EXISTS "Camera profiles are accessible to all authenticated users" ON public.vfse_camera_profiles;
CREATE POLICY "Authenticated users can read camera profiles" 
ON public.vfse_camera_profiles FOR SELECT 
USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admin users can insert camera profiles" 
ON public.vfse_camera_profiles FOR INSERT 
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser')
));
CREATE POLICY "Admin users can update camera profiles" 
ON public.vfse_camera_profiles FOR UPDATE 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser')
));
CREATE POLICY "Admin users can delete camera profiles" 
ON public.vfse_camera_profiles FOR DELETE 
USING (EXISTS (
  SELECT 1 FROM user_roles 
  WHERE user_roles.user_id = auth.uid() 
  AND user_roles.role IN ('super_user', 'org_admin', 'superuser')
));