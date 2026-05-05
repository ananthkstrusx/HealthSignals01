
-- Fix remaining RLS policies to use secure functions instead of checking profiles.role
-- This completes the RLS migration for all tables

-- 1. secure_function_registry
DROP POLICY IF EXISTS "Only admins can manage function registry" ON secure_function_registry;
CREATE POLICY "Only admins can manage function registry" 
ON secure_function_registry
FOR ALL 
USING (
  has_role(auth.uid(), 'super_user') OR 
  has_role(auth.uid(), 'org_admin')
);

-- 2. security_monitoring_events
DROP POLICY IF EXISTS "Admins can view security events" ON security_monitoring_events;
CREATE POLICY "Admins can view security events"
ON security_monitoring_events
FOR SELECT
USING (
  has_role(auth.uid(), 'super_user') OR 
  has_role(auth.uid(), 'org_admin')
);

-- 3. sla_definitions
DROP POLICY IF EXISTS "Admins can manage SLA definitions" ON sla_definitions;
CREATE POLICY "Admins can manage SLA definitions"
ON sla_definitions
FOR ALL
USING (
  has_role(auth.uid(), 'super_user') OR 
  has_role(auth.uid(), 'org_admin')
);

-- 4. synthetic_biomarker_training_data
DROP POLICY IF EXISTS "Super users can manage synthetic training data" ON synthetic_biomarker_training_data;
CREATE POLICY "Super users can manage synthetic training data"
ON synthetic_biomarker_training_data
FOR ALL
USING (has_role(auth.uid(), 'super_user'));

-- 5. synthetic_cognitive_training_data
DROP POLICY IF EXISTS "Super users can delete synthetic cognitive training data" ON synthetic_cognitive_training_data;
DROP POLICY IF EXISTS "Super users can update synthetic cognitive training data" ON synthetic_cognitive_training_data;
DROP POLICY IF EXISTS "Super users can view all synthetic cognitive training data" ON synthetic_cognitive_training_data;

CREATE POLICY "Super users can delete synthetic cognitive training data"
ON synthetic_cognitive_training_data
FOR DELETE
USING (has_role(auth.uid(), 'super_user'));

CREATE POLICY "Super users can update synthetic cognitive training data"
ON synthetic_cognitive_training_data
FOR UPDATE
USING (has_role(auth.uid(), 'super_user'));

CREATE POLICY "Super users can view all synthetic cognitive training data"
ON synthetic_cognitive_training_data
FOR SELECT
USING (has_role(auth.uid(), 'super_user'));

-- 6. synthetic_dermatology_training_data
DROP POLICY IF EXISTS "Super users can delete synthetic dermatology training data" ON synthetic_dermatology_training_data;
DROP POLICY IF EXISTS "Super users can update synthetic dermatology training data" ON synthetic_dermatology_training_data;
DROP POLICY IF EXISTS "Super users can view all synthetic dermatology training data" ON synthetic_dermatology_training_data;

CREATE POLICY "Super users can delete synthetic dermatology training data"
ON synthetic_dermatology_training_data
FOR DELETE
USING (has_role(auth.uid(), 'super_user'));

CREATE POLICY "Super users can update synthetic dermatology training data"
ON synthetic_dermatology_training_data
FOR UPDATE
USING (has_role(auth.uid(), 'super_user'));

CREATE POLICY "Super users can view all synthetic dermatology training data"
ON synthetic_dermatology_training_data
FOR SELECT
USING (has_role(auth.uid(), 'super_user'));

-- 7. synthetic_ecg_configs
DROP POLICY IF EXISTS "Super users can manage synthetic configs" ON synthetic_ecg_configs;
CREATE POLICY "Super users can manage synthetic configs"
ON synthetic_ecg_configs
FOR ALL
USING (has_role(auth.uid(), 'super_user'));

-- 8. synthetic_ecg_samples
DROP POLICY IF EXISTS "Super users can manage synthetic samples" ON synthetic_ecg_samples;
CREATE POLICY "Super users can manage synthetic samples"
ON synthetic_ecg_samples
FOR ALL
USING (has_role(auth.uid(), 'super_user'));

-- 9. synthetic_lifestyle_training_data
DROP POLICY IF EXISTS "Super users can delete synthetic lifestyle training data" ON synthetic_lifestyle_training_data;
DROP POLICY IF EXISTS "Super users can update synthetic lifestyle training data" ON synthetic_lifestyle_training_data;
DROP POLICY IF EXISTS "Super users can view all synthetic lifestyle training data" ON synthetic_lifestyle_training_data;

CREATE POLICY "Super users can delete synthetic lifestyle training data"
ON synthetic_lifestyle_training_data
FOR DELETE
USING (has_role(auth.uid(), 'super_user'));

CREATE POLICY "Super users can update synthetic lifestyle training data"
ON synthetic_lifestyle_training_data
FOR UPDATE
USING (has_role(auth.uid(), 'super_user'));

CREATE POLICY "Super users can view all synthetic lifestyle training data"
ON synthetic_lifestyle_training_data
FOR SELECT
USING (has_role(auth.uid(), 'super_user'));

-- 10. synthetic_neuropsych_training_data
DROP POLICY IF EXISTS "Super users can manage synthetic training data" ON synthetic_neuropsych_training_data;
CREATE POLICY "Super users can manage synthetic training data"
ON synthetic_neuropsych_training_data
FOR ALL
USING (has_role(auth.uid(), 'super_user'));

-- 11. synthetic_symptom_training_data
DROP POLICY IF EXISTS "Super users can delete synthetic symptom training data" ON synthetic_symptom_training_data;
DROP POLICY IF EXISTS "Super users can update synthetic symptom training data" ON synthetic_symptom_training_data;
DROP POLICY IF EXISTS "Super users can view all synthetic symptom training data" ON synthetic_symptom_training_data;

CREATE POLICY "Super users can delete synthetic symptom training data"
ON synthetic_symptom_training_data
FOR DELETE
USING (has_role(auth.uid(), 'super_user'));

CREATE POLICY "Super users can update synthetic symptom training data"
ON synthetic_symptom_training_data
FOR UPDATE
USING (has_role(auth.uid(), 'super_user'));

CREATE POLICY "Super users can view all synthetic symptom training data"
ON synthetic_symptom_training_data
FOR SELECT
USING (has_role(auth.uid(), 'super_user'));
