
-- FIX 1: Audit log forgery
DROP POLICY IF EXISTS "Authenticated users can insert audit logs" ON public.acuvital_access_audit;
CREATE POLICY "Users can insert own audit entries"
  ON public.acuvital_access_audit FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = accessor_id);

DROP POLICY IF EXISTS "Authenticated users can insert audit logs" ON public.pllm_audit_logs;
CREATE POLICY "Users can insert own pllm audit entries"
  ON public.pllm_audit_logs FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- FIX 2: PLLM data injection
DROP POLICY IF EXISTS "Authenticated users can insert learning artifacts" ON public.pllm_learning_artifacts;
CREATE POLICY "Privileged users can insert learning artifacts"
  ON public.pllm_learning_artifacts FOR INSERT TO authenticated
  WITH CHECK (is_privileged_user(auth.uid()));

DROP POLICY IF EXISTS "Authenticated users can insert hypotheses" ON public.pllm_hypotheses;
CREATE POLICY "Privileged users can insert hypotheses"
  ON public.pllm_hypotheses FOR INSERT TO authenticated
  WITH CHECK (is_privileged_user(auth.uid()));

DROP POLICY IF EXISTS "Authenticated users can insert snapshot ingestion" ON public.pllm_snapshot_ingestion;
CREATE POLICY "Privileged users can insert snapshot ingestion"
  ON public.pllm_snapshot_ingestion FOR INSERT TO authenticated
  WITH CHECK (is_privileged_user(auth.uid()));

-- FIX 3: TwinSphere consent enforcement
CREATE OR REPLACE FUNCTION public.can_view_twinsphere_patient(target_patient_id uuid)
  RETURNS boolean
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path = public
AS $$
BEGIN
  IF auth.uid() = target_patient_id THEN RETURN TRUE; END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_roles.user_id = auth.uid() AND role IN ('super_user'::public.user_role, 'org_admin'::public.user_role)) THEN RETURN TRUE; END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_roles.user_id = auth.uid() AND role IN ('physician'::public.user_role, 'nurse'::public.user_role, 'pa_admin'::public.user_role, 'medical_provider'::public.user_role)) THEN
    RETURN EXISTS (
      SELECT 1 FROM public.patient_medical_team_consents
      WHERE patient_medical_team_consents.patient_id = target_patient_id
        AND patient_medical_team_consents.medical_team_member_id = auth.uid()
        AND patient_medical_team_consents.consent_granted = true
        AND patient_medical_team_consents.revoked_date IS NULL
        AND (patient_medical_team_consents.expires_at IS NULL OR patient_medical_team_consents.expires_at > now())
    );
  END IF;
  IF EXISTS (SELECT 1 FROM public.senior_family_members WHERE family_member_id = auth.uid() AND senior_id = target_patient_id AND status = 'approved') THEN RETURN TRUE; END IF;
  RETURN FALSE;
END;
$$;

-- FIX 4: Unlock token safe view
CREATE OR REPLACE VIEW public.account_lockouts_safe
WITH (security_invoker = on)
AS
  SELECT al.id, al.created_at, al.updated_at, al.email, al.user_id, al.locked_at, al.locked_reason,
    al.unlocked_at, al.unlocked_by, al.is_active, al.failed_attempts_count, al.last_attempt_at,
    al.unlock_method, al.ip_addresses, al.user_agents
  FROM public.account_lockouts al;

-- FIX 5: Cross-study participant scoping
CREATE TABLE IF NOT EXISTS public.aibvm_study_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  study_id text NOT NULL,
  researcher_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(study_id, researcher_id)
);
ALTER TABLE public.aibvm_study_assignments ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'aibvm_study_assignments' AND policyname = 'Admins manage study assignments') THEN
    EXECUTE 'CREATE POLICY "Admins manage study assignments" ON public.aibvm_study_assignments FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN (''super_user''::public.user_role, ''org_admin''::public.user_role))) WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN (''super_user''::public.user_role, ''org_admin''::public.user_role)))';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'aibvm_study_assignments' AND policyname = 'Researchers view own assignments') THEN
    EXECUTE 'CREATE POLICY "Researchers view own assignments" ON public.aibvm_study_assignments FOR SELECT TO authenticated USING (auth.uid() = researcher_id)';
  END IF;
END $$;

DROP POLICY IF EXISTS "ml_authorized_aibvm_participants" ON public.aibvm_participants;

CREATE POLICY "super_user_aibvm_participants"
  ON public.aibvm_participants FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'super_user'::public.user_role))
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'super_user'::public.user_role));

CREATE POLICY "ml_researcher_scoped_aibvm_participants"
  ON public.aibvm_participants FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      JOIN public.aibvm_study_assignments sa ON sa.researcher_id = ur.user_id
      WHERE ur.user_id = auth.uid() AND ur.role = 'ml_researcher'::public.user_role
        AND sa.study_id = aibvm_participants.study_id
    )
  );
