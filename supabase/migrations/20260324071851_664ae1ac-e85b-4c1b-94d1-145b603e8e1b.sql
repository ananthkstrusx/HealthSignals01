-- ============================================================
-- FIX 1: Physician Ratings PHI Exposure (error level)
-- Replace USING(true) SELECT with scoped access
-- ============================================================

DROP POLICY IF EXISTS "Anyone can view physician ratings" ON physician_ratings;

CREATE POLICY "physician_ratings_scoped_select"
  ON physician_ratings FOR SELECT TO authenticated
  USING (
    auth.uid() = patient_id OR
    auth.uid() = physician_id OR
    public.is_admin_or_super_user()
  );

-- ============================================================
-- FIX 2: Replace all hardcoded email RLS with role-based access
-- Using is_ml_authorized() security definer function
-- ============================================================

CREATE OR REPLACE FUNCTION public.is_ml_authorized(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('ml_researcher', 'super_user')
  );
$$;

-- ai_gcobi_parameters
DROP POLICY IF EXISTS "GCOBI access for authorized emails only" ON ai_gcobi_parameters;
CREATE POLICY "ml_authorized_gcobi_access"
  ON ai_gcobi_parameters FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- ai_genomics_llm_finetuning_sessions
DROP POLICY IF EXISTS "Authorized users can manage LLM sessions" ON ai_genomics_llm_finetuning_sessions;
CREATE POLICY "ml_authorized_genomics_llm_sessions"
  ON ai_genomics_llm_finetuning_sessions FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_ml_authorized(auth.uid()));

-- ai_wellbeing_correlation_coefficients
DROP POLICY IF EXISTS "Authorized access only for correlation coefficients" ON ai_wellbeing_correlation_coefficients;
CREATE POLICY "ml_authorized_correlation_coefficients"
  ON ai_wellbeing_correlation_coefficients FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- aibvm_audit_logs
DROP POLICY IF EXISTS "Forecura emails only - audit logs" ON aibvm_audit_logs;
CREATE POLICY "ml_authorized_aibvm_audit_logs"
  ON aibvm_audit_logs FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- aibvm_lab_data
DROP POLICY IF EXISTS "Forecura emails only - lab data" ON aibvm_lab_data;
CREATE POLICY "ml_authorized_aibvm_lab_data"
  ON aibvm_lab_data FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- aibvm_lab_partners
DROP POLICY IF EXISTS "Lab partners access for Forecura emails" ON aibvm_lab_partners;
CREATE POLICY "ml_authorized_aibvm_lab_partners"
  ON aibvm_lab_partners FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- aibvm_measurements
DROP POLICY IF EXISTS "Forecura emails only - measurements" ON aibvm_measurements;
CREATE POLICY "ml_authorized_aibvm_measurements"
  ON aibvm_measurements FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- aibvm_notifications
DROP POLICY IF EXISTS "Forecura emails only - notifications" ON aibvm_notifications;
CREATE POLICY "ml_authorized_aibvm_notifications"
  ON aibvm_notifications FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- aibvm_participants
DROP POLICY IF EXISTS "Forecura emails only - participants" ON aibvm_participants;
CREATE POLICY "ml_authorized_aibvm_participants"
  ON aibvm_participants FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- aibvm_regions
DROP POLICY IF EXISTS "Regions read access for AIBVM users" ON aibvm_regions;
DROP POLICY IF EXISTS "Regions write access for Forecura emails" ON aibvm_regions;
CREATE POLICY "ml_authorized_aibvm_regions"
  ON aibvm_regions FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- aibvm_sync_status
DROP POLICY IF EXISTS "Forecura emails only - sync status" ON aibvm_sync_status;
CREATE POLICY "ml_authorized_aibvm_sync_status"
  ON aibvm_sync_status FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- aibvm_validation_metrics
DROP POLICY IF EXISTS "Forecura emails only - validation metrics" ON aibvm_validation_metrics;
CREATE POLICY "ml_authorized_aibvm_validation_metrics"
  ON aibvm_validation_metrics FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- ecg_llm_evaluations
DROP POLICY IF EXISTS "Super users can manage ECG LLM evaluations" ON ecg_llm_evaluations;
CREATE POLICY "ml_authorized_ecg_llm_evaluations"
  ON ecg_llm_evaluations FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- ecg_llm_finetuning_sessions
DROP POLICY IF EXISTS "Super users can manage ECG LLM sessions" ON ecg_llm_finetuning_sessions;
CREATE POLICY "ml_authorized_ecg_llm_sessions"
  ON ecg_llm_finetuning_sessions FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- ecg_llm_training_data
DROP POLICY IF EXISTS "Super users can manage ECG LLM training data" ON ecg_llm_training_data;
CREATE POLICY "ml_authorized_ecg_llm_training_data"
  ON ecg_llm_training_data FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- gracelink_phi4_agent_configs
DROP POLICY IF EXISTS "Restricted access to GraceLink agent configs" ON gracelink_phi4_agent_configs;
CREATE POLICY "ml_authorized_gracelink_agent_configs"
  ON gracelink_phi4_agent_configs FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_ml_authorized(auth.uid()));

-- gracelink_phi4_finetuning_sessions
DROP POLICY IF EXISTS "Restricted access to GraceLink finetuning sessions" ON gracelink_phi4_finetuning_sessions;
CREATE POLICY "ml_authorized_gracelink_finetuning_sessions"
  ON gracelink_phi4_finetuning_sessions FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_ml_authorized(auth.uid()));

-- gracelink_phi4_inference_results
DROP POLICY IF EXISTS "Restricted access to GraceLink inference results" ON gracelink_phi4_inference_results;
CREATE POLICY "ml_authorized_gracelink_inference_results"
  ON gracelink_phi4_inference_results FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_ml_authorized(auth.uid()));

-- gracelink_phi4_training_data
DROP POLICY IF EXISTS "Restricted access to GraceLink training data" ON gracelink_phi4_training_data;
CREATE POLICY "ml_authorized_gracelink_training_data"
  ON gracelink_phi4_training_data FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_ml_authorized(auth.uid()));

-- hrv_ml_training_data
DROP POLICY IF EXISTS "Restricted access to HRV ML training data" ON hrv_ml_training_data;
CREATE POLICY "ml_authorized_hrv_ml_training_data"
  ON hrv_ml_training_data FOR ALL TO authenticated
  USING (auth.uid() = user_id OR public.is_ml_authorized(auth.uid()));

-- llm_model_registry
DROP POLICY IF EXISTS "llm_model_registry_access" ON llm_model_registry;
CREATE POLICY "ml_authorized_llm_model_registry"
  ON llm_model_registry FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- llm_subgroup_adapters
DROP POLICY IF EXISTS "llm_subgroup_adapters_access" ON llm_subgroup_adapters;
CREATE POLICY "ml_authorized_llm_subgroup_adapters"
  ON llm_subgroup_adapters FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- llm_training_datasets
DROP POLICY IF EXISTS "llm_training_datasets_access" ON llm_training_datasets;
CREATE POLICY "ml_authorized_llm_training_datasets"
  ON llm_training_datasets FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- llm_training_jobs
DROP POLICY IF EXISTS "llm_training_jobs_access" ON llm_training_jobs;
CREATE POLICY "ml_authorized_llm_training_jobs"
  ON llm_training_jobs FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- neuropsych_llm_model_configs
DROP POLICY IF EXISTS "Authorized users can manage configs" ON neuropsych_llm_model_configs;
CREATE POLICY "ml_authorized_neuropsych_configs"
  ON neuropsych_llm_model_configs FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- neuropsych_llm_model_metrics
DROP POLICY IF EXISTS "Authorized users can view metrics" ON neuropsych_llm_model_metrics;
CREATE POLICY "ml_authorized_neuropsych_metrics"
  ON neuropsych_llm_model_metrics FOR SELECT TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- neuropsych_llm_training_data
DROP POLICY IF EXISTS "Authorized users can manage training data" ON neuropsych_llm_training_data;
CREATE POLICY "ml_authorized_neuropsych_training_data"
  ON neuropsych_llm_training_data FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));

-- synthetic_ecg_dataset
DROP POLICY IF EXISTS "Specific emails can manage synthetic ECG data" ON synthetic_ecg_dataset;
CREATE POLICY "ml_authorized_synthetic_ecg_dataset"
  ON synthetic_ecg_dataset FOR ALL TO authenticated
  USING (public.is_ml_authorized(auth.uid()));