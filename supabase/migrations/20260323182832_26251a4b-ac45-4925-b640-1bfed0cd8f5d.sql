
-- =====================================================
-- CLM: Coefficient Lifecycle Management Tables
-- =====================================================

-- 1. Master coefficients (global system-level defaults)
CREATE TABLE public.clm_coefficients_master (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version TEXT NOT NULL,
  system TEXT NOT NULL,
  coefficient_name TEXT NOT NULL,
  value FLOAT NOT NULL,
  min_value FLOAT NOT NULL DEFAULT 0.5,
  max_value FLOAT NOT NULL DEFAULT 2.0,
  source TEXT NOT NULL DEFAULT 'synthetic',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.clm_coefficients_master ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read master coefficients"
  ON public.clm_coefficients_master FOR SELECT TO authenticated USING (true);

-- 2. Override table (region/phenotype-specific adjustments)
CREATE TABLE public.clm_coefficients_override (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region TEXT,
  ethnicity TEXT,
  bmi_bucket TEXT,
  fitzpatrick TEXT,
  coefficient_name TEXT NOT NULL,
  adjustment_factor FLOAT NOT NULL DEFAULT 1.0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.clm_coefficients_override ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read coefficient overrides"
  ON public.clm_coefficients_override FOR SELECT TO authenticated USING (true);

-- 3. Drift log (per-user coefficient drift tracking)
CREATE TABLE public.clm_drift_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  coefficient_name TEXT NOT NULL,
  current_value FLOAT NOT NULL,
  synthetic_value FLOAT NOT NULL,
  drift_value FLOAT NOT NULL,
  drift_percent FLOAT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ok',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.clm_drift_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own drift logs"
  ON public.clm_drift_log FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own drift logs"
  ON public.clm_drift_log FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 4. Coefficient audit trail (immutable history)
CREATE TABLE public.clm_coefficient_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  coefficient_name TEXT NOT NULL,
  old_value FLOAT,
  new_value FLOAT NOT NULL,
  reason TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'learning',
  version_from TEXT,
  version_to TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.clm_coefficient_audit ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own audit logs"
  ON public.clm_coefficient_audit FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own audit logs"
  ON public.clm_coefficient_audit FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX idx_clm_master_active ON public.clm_coefficients_master(is_active, system);
CREATE INDEX idx_clm_override_lookup ON public.clm_coefficients_override(coefficient_name, region, ethnicity, is_active);
CREATE INDEX idx_clm_drift_user ON public.clm_drift_log(user_id, created_at DESC);
CREATE INDEX idx_clm_audit_user ON public.clm_coefficient_audit(user_id, created_at DESC);
