
-- ═══════════════════════════════════════════════════════
-- DACL + CDAS: Disease Priors, Screening Alerts, Alert Config
-- ═══════════════════════════════════════════════════════

-- 1. disease_priors table
CREATE TABLE public.disease_priors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region TEXT NOT NULL,
  ethnicity TEXT NOT NULL,
  condition TEXT NOT NULL,
  prior_multiplier NUMERIC NOT NULL DEFAULT 1.0,
  bmi_threshold_override NUMERIC,
  metric_weights JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  version TEXT NOT NULL DEFAULT '1.0.0',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.disease_priors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read disease_priors"
  ON public.disease_priors FOR SELECT TO authenticated
  USING (true);

-- 2. screening_alerts table
CREATE TABLE public.screening_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scan_id TEXT,
  priority TEXT NOT NULL DEFAULT 'low',
  alert_type TEXT NOT NULL,
  message TEXT NOT NULL,
  anomaly_flag BOOLEAN DEFAULT false,
  population_risk TEXT,
  dacl_context JSONB DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'active',
  suppressed BOOLEAN DEFAULT false,
  suppression_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  viewed_at TIMESTAMPTZ,
  dismissed_at TIMESTAMPTZ
);

ALTER TABLE public.screening_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read screening_alerts"
  ON public.screening_alerts FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert screening_alerts"
  ON public.screening_alerts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update screening_alerts"
  ON public.screening_alerts FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL);

-- 3. screening_alert_config table
CREATE TABLE public.screening_alert_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  is_active BOOLEAN DEFAULT true,
  suppression_window_hours INTEGER DEFAULT 24,
  escalation_scan_threshold INTEGER DEFAULT 3,
  low_confidence_suppress_threshold NUMERIC DEFAULT 0.6,
  escalation_rules JSONB DEFAULT '{}'::jsonb,
  suppression_rules JSONB DEFAULT '{}'::jsonb,
  config_version TEXT NOT NULL DEFAULT '1.0.0',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.screening_alert_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read screening_alert_config"
  ON public.screening_alert_config FOR SELECT TO authenticated
  USING (true);

-- 4. Add dacl_context column to screening_results
ALTER TABLE public.screening_results
  ADD COLUMN IF NOT EXISTS dacl_context JSONB DEFAULT '{}'::jsonb;

-- 5. Add dacl_config column to psl_screening_config
ALTER TABLE public.psl_screening_config
  ADD COLUMN IF NOT EXISTS dacl_config JSONB DEFAULT '{"max_amplification": 1.5, "bmi_bands": {"underweight": 18.5, "normal": 25, "overweight": 30, "obese": 35, "asian_normal": 23, "asian_overweight": 27.5}, "enabled": true}'::jsonb;

-- 6. Seed initial disease priors
INSERT INTO public.disease_priors (region, ethnicity, condition, prior_multiplier, bmi_threshold_override, metric_weights, version) VALUES
  ('Asia', 'ASIAN_SOUTH', 'diabetes', 1.4, 23, '{"glucose": 1.3, "hba1c": 1.3}', '1.0.0'),
  ('Asia', 'ASIAN_SOUTH', 'hypertension', 1.2, 23, '{"systolic_bp": 1.2, "diastolic_bp": 1.2}', '1.0.0'),
  ('Asia', 'ASIAN_SOUTH', 'cardiovascular', 1.3, 23, '{"heartRate": 1.1, "hrv": 1.2}', '1.0.0'),
  ('Asia', 'ASIAN_EAST', 'diabetes', 1.2, 23, '{"glucose": 1.2, "hba1c": 1.2}', '1.0.0'),
  ('Asia', 'ASIAN_SOUTHEAST', 'diabetes', 1.3, 23, '{"glucose": 1.2, "hba1c": 1.2}', '1.0.0'),
  ('Middle East', 'MIDDLE_EASTERN_ARAB', 'diabetes', 1.3, NULL, '{"glucose": 1.3, "hba1c": 1.2}', '1.0.0'),
  ('Middle East', 'MIDDLE_EASTERN_ARAB', 'metabolic_syndrome', 1.3, NULL, '{"cholesterol": 1.2, "glucose": 1.2}', '1.0.0'),
  ('Africa', 'AFRICAN_SUB_SAHARAN', 'hypertension', 1.4, NULL, '{"systolic_bp": 1.3, "diastolic_bp": 1.3}', '1.0.0'),
  ('North America', 'AMERICAN_AFRICAN', 'hypertension', 1.3, NULL, '{"systolic_bp": 1.2, "diastolic_bp": 1.2}', '1.0.0'),
  ('Europe', 'EUROPEAN_CAUCASIAN', 'cardiovascular', 1.1, NULL, '{"heartRate": 1.05, "hrv": 1.1}', '1.0.0'),
  ('Oceania', 'OCEANIAN_PACIFIC', 'diabetes', 1.4, 26, '{"glucose": 1.3, "hba1c": 1.3}', '1.0.0'),
  ('South America', 'LATIN_INDIGENOUS', 'diabetes', 1.2, NULL, '{"glucose": 1.2}', '1.0.0');

-- 7. Seed initial alert config
INSERT INTO public.screening_alert_config (is_active, suppression_window_hours, escalation_scan_threshold, low_confidence_suppress_threshold, escalation_rules, suppression_rules, config_version) VALUES
  (true, 24, 3, 0.6,
   '{"sustained_anomaly_escalate": true, "critical_no_suppress": true}',
   '{"duplicate_window_hours": 24, "low_confidence_suppress": true, "minor_fluctuation_ignore": true}',
   '1.0.0');
