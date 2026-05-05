
-- Clinical Oversight Agent Tables
-- Table 1: clinical_oversight_validations (immutable by RLS)
CREATE TABLE IF NOT EXISTS public.clinical_oversight_validations (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scan_id        text,
  agent_version  text NOT NULL DEFAULT '1.0.0',
  overall_status text NOT NULL,
  checklist      jsonb NOT NULL,
  explanation    text NOT NULL,
  input_summary  jsonb,
  created_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_overall_status CHECK (overall_status IN ('validated','reduced_confidence','not_validated'))
);

ALTER TABLE public.clinical_oversight_validations ENABLE ROW LEVEL SECURITY;

-- Super user can SELECT all records (for audit)
CREATE POLICY "cov_super_user_read_all" ON public.clinical_oversight_validations
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_user')
  );

-- Authenticated users can INSERT their own
CREATE POLICY "cov_users_insert_own" ON public.clinical_oversight_validations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- NO UPDATE or DELETE policies = immutability enforced by RLS

-- Table 2: clinical_oversight_audit_annotations
CREATE TABLE IF NOT EXISTS public.clinical_oversight_audit_annotations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  validation_id   uuid REFERENCES public.clinical_oversight_validations(id) ON DELETE CASCADE,
  annotator_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  annotation_text text NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.clinical_oversight_audit_annotations ENABLE ROW LEVEL SECURITY;

-- Super user only can read and write annotations
CREATE POLICY "coaa_super_user_all" ON public.clinical_oversight_audit_annotations
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_user')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_user')
  );

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_cov_user_id ON public.clinical_oversight_validations(user_id);
CREATE INDEX IF NOT EXISTS idx_cov_created_at ON public.clinical_oversight_validations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cov_overall_status ON public.clinical_oversight_validations(overall_status);
CREATE INDEX IF NOT EXISTS idx_coaa_validation_id ON public.clinical_oversight_audit_annotations(validation_id);
