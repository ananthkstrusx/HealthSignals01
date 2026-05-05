-- ============================================================================
-- FORECURA TWINSPHERE CTM™ - Clinical Trial Mode Database Schema
-- Provides controlled, protocol-aligned longitudinal data governance
-- ============================================================================

-- 1. CTM Configuration Table (Trial Mode settings)
CREATE TABLE IF NOT EXISTS public.ctm_configuration (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_mode_enabled BOOLEAN NOT NULL DEFAULT false,
  authorized_controller_email TEXT NOT NULL DEFAULT 'asubramanian@forecura.ai',
  authorized_controller_user_id UUID REFERENCES auth.users(id),
  read_only_enforcement BOOLEAN NOT NULL DEFAULT true,
  last_mode_change_at TIMESTAMPTZ,
  last_mode_change_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT single_config CHECK (id IS NOT NULL)
);

-- 2. Trial Protocols Table
CREATE TABLE IF NOT EXISTS public.ctm_trial_protocols (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  protocol_id TEXT NOT NULL UNIQUE,
  protocol_name TEXT NOT NULL,
  study_phase TEXT NOT NULL CHECK (study_phase IN ('Phase I', 'Phase II', 'Phase III', 'Phase IV', 'Observational')),
  trial_start_date DATE NOT NULL,
  trial_end_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_locked BOOLEAN NOT NULL DEFAULT false,
  locked_at TIMESTAMPTZ,
  locked_by UUID REFERENCES auth.users(id),
  sponsor_name TEXT,
  principal_investigator TEXT,
  irb_approval_number TEXT,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- 3. Trial Observation Windows Table
CREATE TABLE IF NOT EXISTS public.ctm_observation_windows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  protocol_id UUID REFERENCES public.ctm_trial_protocols(id) ON DELETE CASCADE NOT NULL,
  window_name TEXT NOT NULL,
  window_start_date DATE NOT NULL,
  window_end_date DATE NOT NULL,
  window_duration_days INTEGER GENERATED ALWAYS AS (window_end_date - window_start_date) STORED,
  is_locked BOOLEAN NOT NULL DEFAULT false,
  locked_at TIMESTAMPTZ,
  locked_by UUID REFERENCES auth.users(id),
  lock_reason TEXT,
  data_points_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT valid_window_dates CHECK (window_end_date >= window_start_date)
);

-- 4. Data Quality Metrics Table
CREATE TABLE IF NOT EXISTS public.ctm_data_quality_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  protocol_id UUID REFERENCES public.ctm_trial_protocols(id) ON DELETE CASCADE NOT NULL,
  observation_window_id UUID REFERENCES public.ctm_observation_windows(id) ON DELETE CASCADE,
  completeness_percentage DECIMAL(5,2) NOT NULL DEFAULT 0,
  vitals_coverage DECIMAL(5,2) DEFAULT 0,
  biomarkers_coverage DECIMAL(5,2) DEFAULT 0,
  imaging_coverage DECIMAL(5,2) DEFAULT 0,
  lab_results_coverage DECIMAL(5,2) DEFAULT 0,
  missing_data_count INTEGER DEFAULT 0,
  adherence_rate DECIMAL(5,2) DEFAULT 0,
  quality_score DECIMAL(5,2) DEFAULT 0,
  computed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Version-Locked Analyses Table
CREATE TABLE IF NOT EXISTS public.ctm_version_locked_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  protocol_id UUID REFERENCES public.ctm_trial_protocols(id) ON DELETE CASCADE NOT NULL,
  observation_window_id UUID REFERENCES public.ctm_observation_windows(id) ON DELETE CASCADE,
  model_name TEXT NOT NULL,
  model_version TEXT NOT NULL,
  model_hash TEXT,
  analysis_output JSONB NOT NULL DEFAULT '{}',
  output_timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  no_adaptive_behavior_confirmed BOOLEAN NOT NULL DEFAULT true,
  verification_signature TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- 6. Cohort Summary Table (De-identified, aggregated)
CREATE TABLE IF NOT EXISTS public.ctm_cohort_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  protocol_id UUID REFERENCES public.ctm_trial_protocols(id) ON DELETE CASCADE NOT NULL,
  observation_window_id UUID REFERENCES public.ctm_observation_windows(id) ON DELETE CASCADE,
  total_participants INTEGER NOT NULL DEFAULT 0,
  active_participants INTEGER NOT NULL DEFAULT 0,
  completed_participants INTEGER NOT NULL DEFAULT 0,
  withdrawn_participants INTEGER NOT NULL DEFAULT 0,
  age_range_min INTEGER,
  age_range_max INTEGER,
  gender_distribution JSONB DEFAULT '{}',
  aggregated_metrics JSONB DEFAULT '{}',
  summary_generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- 7. Audit Logs Table (Immutable)
CREATE TABLE IF NOT EXISTS public.ctm_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action_type TEXT NOT NULL CHECK (action_type IN (
    'MODE_ENABLED', 'MODE_DISABLED', 
    'PROTOCOL_CREATED', 'PROTOCOL_LOCKED', 'PROTOCOL_UPDATED',
    'WINDOW_CREATED', 'WINDOW_LOCKED',
    'ANALYSIS_GENERATED', 'EXPORT_REQUESTED', 'EXPORT_COMPLETED',
    'ACCESS_GRANTED', 'ACCESS_REVOKED', 'VIEW_ACCESSED'
  )),
  entity_type TEXT NOT NULL,
  entity_id UUID,
  performed_by UUID REFERENCES auth.users(id) NOT NULL,
  performed_by_email TEXT,
  action_details JSONB NOT NULL DEFAULT '{}',
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Data Export Requests Table
CREATE TABLE IF NOT EXISTS public.ctm_export_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  protocol_id UUID REFERENCES public.ctm_trial_protocols(id) ON DELETE CASCADE NOT NULL,
  observation_window_id UUID REFERENCES public.ctm_observation_windows(id) ON DELETE CASCADE,
  export_type TEXT NOT NULL CHECK (export_type IN ('protocol_data', 'cohort_summary', 'audit_log', 'full_export')),
  export_format TEXT NOT NULL DEFAULT 'csv' CHECK (export_format IN ('csv', 'json', 'xlsx')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  file_path TEXT,
  requested_by UUID REFERENCES auth.users(id) NOT NULL,
  completed_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on all CTM tables
ALTER TABLE public.ctm_configuration ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ctm_trial_protocols ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ctm_observation_windows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ctm_data_quality_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ctm_version_locked_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ctm_cohort_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ctm_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ctm_export_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies: super_user only access
CREATE POLICY "ctm_configuration_super_user_select" ON public.ctm_configuration
  FOR SELECT TO authenticated USING (public.is_admin_or_super_user());

CREATE POLICY "ctm_configuration_super_user_update" ON public.ctm_configuration
  FOR UPDATE TO authenticated
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY "ctm_trial_protocols_super_user" ON public.ctm_trial_protocols
  FOR ALL TO authenticated USING (public.is_admin_or_super_user());

CREATE POLICY "ctm_observation_windows_super_user" ON public.ctm_observation_windows
  FOR ALL TO authenticated USING (public.is_admin_or_super_user());

CREATE POLICY "ctm_data_quality_metrics_super_user" ON public.ctm_data_quality_metrics
  FOR ALL TO authenticated USING (public.is_admin_or_super_user());

CREATE POLICY "ctm_version_locked_analyses_super_user" ON public.ctm_version_locked_analyses
  FOR ALL TO authenticated USING (public.is_admin_or_super_user());

CREATE POLICY "ctm_cohort_summaries_super_user" ON public.ctm_cohort_summaries
  FOR ALL TO authenticated USING (public.is_admin_or_super_user());

CREATE POLICY "ctm_audit_logs_super_user_select" ON public.ctm_audit_logs
  FOR SELECT TO authenticated USING (public.is_admin_or_super_user());

CREATE POLICY "ctm_audit_logs_super_user_insert" ON public.ctm_audit_logs
  FOR INSERT TO authenticated WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY "ctm_export_requests_super_user" ON public.ctm_export_requests
  FOR ALL TO authenticated USING (public.is_admin_or_super_user());

-- Insert initial configuration (singleton pattern)
INSERT INTO public.ctm_configuration (
  id, 
  trial_mode_enabled, 
  authorized_controller_email, 
  read_only_enforcement
) VALUES (
  '00000000-0000-0000-0000-000000000001',
  false,
  'asubramanian@forecura.ai',
  true
) ON CONFLICT (id) DO NOTHING;

-- Function to check if user is authorized CTM controller
CREATE OR REPLACE FUNCTION public.is_ctm_authorized_controller()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    JOIN public.ctm_configuration c ON c.authorized_controller_email = u.email
    WHERE u.id = auth.uid()
  )
$$;

-- Function to log CTM audit events
CREATE OR REPLACE FUNCTION public.log_ctm_audit(
  p_action_type TEXT,
  p_entity_type TEXT,
  p_entity_id UUID,
  p_action_details JSONB DEFAULT '{}'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_log_id UUID;
  v_user_email TEXT;
BEGIN
  SELECT email INTO v_user_email FROM auth.users WHERE id = auth.uid();
  
  INSERT INTO public.ctm_audit_logs (
    action_type,
    entity_type,
    entity_id,
    performed_by,
    performed_by_email,
    action_details
  ) VALUES (
    p_action_type,
    p_entity_type,
    p_entity_id,
    auth.uid(),
    v_user_email,
    p_action_details
  ) RETURNING id INTO v_log_id;
  
  RETURN v_log_id;
END;
$$;

-- Trigger to update timestamps
CREATE OR REPLACE FUNCTION public.update_ctm_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ctm_configuration_updated_at
  BEFORE UPDATE ON public.ctm_configuration
  FOR EACH ROW EXECUTE FUNCTION public.update_ctm_updated_at();

CREATE TRIGGER update_ctm_trial_protocols_updated_at
  BEFORE UPDATE ON public.ctm_trial_protocols
  FOR EACH ROW EXECUTE FUNCTION public.update_ctm_updated_at();

CREATE TRIGGER update_ctm_observation_windows_updated_at
  BEFORE UPDATE ON public.ctm_observation_windows
  FOR EACH ROW EXECUTE FUNCTION public.update_ctm_updated_at();