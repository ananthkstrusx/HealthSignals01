
-- SECURITY FIX 1: Replace raw_user_meta_data role checks with user_roles table on patient_prescreens
-- This prevents privilege escalation via supabase.auth.updateUser()

-- Drop the vulnerable policies
DROP POLICY IF EXISTS "Medical staff can view all prescreens" ON public.patient_prescreens;
DROP POLICY IF EXISTS "Medical staff can insert and update prescreens" ON public.patient_prescreens;

-- Create secure replacement using user_roles table
CREATE POLICY "Medical staff can view all prescreens"
  ON public.patient_prescreens
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
        AND user_roles.role IN ('nurse', 'physician', 'org_admin', 'super_user')
    )
  );

CREATE POLICY "Medical staff can insert and update prescreens"
  ON public.patient_prescreens
  FOR ALL
  TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
        AND user_roles.role IN ('nurse', 'physician', 'org_admin', 'super_user')
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
        AND user_roles.role IN ('nurse', 'physician', 'org_admin', 'super_user')
    )
  );

-- SECURITY FIX 2: Scope PLLM tables to twin owner / super_user instead of USING(true)
-- Helper function to check if user owns a twin
CREATE OR REPLACE FUNCTION public.owns_twin(_user_id uuid, _twin_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.twinsphere_patient_models
    WHERE patient_id = _user_id AND id = _twin_id
  );
$$;

-- Helper function to check super_user or medical role
CREATE OR REPLACE FUNCTION public.is_privileged_user(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('super_user', 'org_admin', 'physician')
  );
$$;

-- pllm_learning_artifacts
DROP POLICY IF EXISTS "Authenticated users can view learning artifacts" ON public.pllm_learning_artifacts;
CREATE POLICY "Users view own or privileged learning artifacts"
  ON public.pllm_learning_artifacts FOR SELECT TO authenticated
  USING (public.owns_twin(auth.uid(), twin_id) OR public.is_privileged_user(auth.uid()));

-- pllm_hypotheses
DROP POLICY IF EXISTS "Authenticated users can view hypotheses" ON public.pllm_hypotheses;
CREATE POLICY "Users view own or privileged hypotheses"
  ON public.pllm_hypotheses FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pllm_learning_artifacts la
      WHERE la.id = pllm_hypotheses.artifact_id
        AND (public.owns_twin(auth.uid(), la.twin_id) OR public.is_privileged_user(auth.uid()))
    )
  );

-- pllm_audit_logs
DROP POLICY IF EXISTS "Authenticated users can view audit logs" ON public.pllm_audit_logs;
CREATE POLICY "Users view own or privileged audit logs"
  ON public.pllm_audit_logs FOR SELECT TO authenticated
  USING (public.is_privileged_user(auth.uid()));

-- pllm_snapshot_ingestion
DROP POLICY IF EXISTS "Authenticated users can view snapshot ingestion" ON public.pllm_snapshot_ingestion;
CREATE POLICY "Users view own or privileged snapshot ingestion"
  ON public.pllm_snapshot_ingestion FOR SELECT TO authenticated
  USING (public.is_privileged_user(auth.uid()));

-- pllm_pattern_discoveries: replace ALL with scoped policies
DROP POLICY IF EXISTS "Authenticated users can manage pattern discoveries" ON public.pllm_pattern_discoveries;
CREATE POLICY "Privileged users manage pattern discoveries"
  ON public.pllm_pattern_discoveries FOR ALL TO authenticated
  USING (public.is_privileged_user(auth.uid()))
  WITH CHECK (public.is_privileged_user(auth.uid()));

-- pllm_temporal_states: replace ALL with scoped policies
DROP POLICY IF EXISTS "Authenticated users can manage temporal states" ON public.pllm_temporal_states;
CREATE POLICY "Privileged users manage temporal states"
  ON public.pllm_temporal_states FOR ALL TO authenticated
  USING (public.is_privileged_user(auth.uid()))
  WITH CHECK (public.is_privileged_user(auth.uid()));
