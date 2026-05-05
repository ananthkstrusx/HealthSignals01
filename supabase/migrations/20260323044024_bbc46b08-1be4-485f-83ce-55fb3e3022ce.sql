
-- PSL/IADL Configuration (single active row, all config in JSONB)
CREATE TABLE public.psl_screening_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  config_version TEXT NOT NULL,
  confidence_weights JSONB NOT NULL,
  confidence_gates JSONB NOT NULL,
  risk_bands JSONB NOT NULL,
  risk_fusion_weights JSONB NOT NULL,
  spike_thresholds JSONB NOT NULL,
  spike_weights JSONB NOT NULL,
  multi_signal_patterns JSONB NOT NULL DEFAULT '[]',
  temporal_rules JSONB NOT NULL DEFAULT '{}',
  baseline_config JSONB NOT NULL DEFAULT '{}',
  anomaly_confidence_filter JSONB NOT NULL DEFAULT '{}',
  cohort_distributions JSONB NOT NULL DEFAULT '{}',
  distribution_blend JSONB NOT NULL DEFAULT '{}',
  testing_overrides JSONB NOT NULL DEFAULT '{}',
  is_active BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_active_psl_config ON public.psl_screening_config (id) WHERE (is_active = true);
ALTER TABLE public.psl_screening_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can read active config" ON public.psl_screening_config FOR SELECT TO authenticated USING (is_active = true);

-- User baselines
CREATE TABLE public.user_baselines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  metric TEXT NOT NULL,
  baseline_value DOUBLE PRECISION NOT NULL,
  mean_value DOUBLE PRECISION NOT NULL,
  std_value DOUBLE PRECISION NOT NULL DEFAULT 0,
  scan_count INTEGER NOT NULL DEFAULT 0,
  recent_values JSONB NOT NULL DEFAULT '[]',
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, metric)
);

ALTER TABLE public.user_baselines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own baselines" ON public.user_baselines FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own baselines" ON public.user_baselines FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own baselines" ON public.user_baselines FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- Anomaly events
CREATE TABLE public.anomaly_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  scan_id TEXT,
  metric TEXT NOT NULL,
  current_value DOUBLE PRECISION NOT NULL,
  baseline_value DOUBLE PRECISION,
  delta DOUBLE PRECISION,
  z_score DOUBLE PRECISION,
  spike_score DOUBLE PRECISION,
  severity TEXT NOT NULL DEFAULT 'low',
  anomaly_type TEXT NOT NULL DEFAULT 'acute',
  confidence DOUBLE PRECISION NOT NULL DEFAULT 0,
  multi_signal_corroboration JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.anomaly_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own anomalies" ON public.anomaly_events FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own anomalies" ON public.anomaly_events FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Screening results
CREATE TABLE public.screening_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  scan_id TEXT,
  confidence DOUBLE PRECISION NOT NULL DEFAULT 0,
  confidence_gate TEXT NOT NULL DEFAULT 'reject',
  population_risk TEXT NOT NULL DEFAULT 'unknown',
  percentiles JSONB DEFAULT '{}',
  anomaly_flag BOOLEAN NOT NULL DEFAULT FALSE,
  anomaly_details JSONB DEFAULT '{}',
  final_priority TEXT NOT NULL DEFAULT 'normal',
  final_reason TEXT,
  action_recommendation TEXT,
  testing_mode BOOLEAN NOT NULL DEFAULT FALSE,
  debug_data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.screening_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own screening" ON public.screening_results FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own screening" ON public.screening_results FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Seed initial active config
INSERT INTO public.psl_screening_config (
  config_version, confidence_weights, confidence_gates, risk_bands, risk_fusion_weights,
  spike_thresholds, spike_weights, multi_signal_patterns, temporal_rules, baseline_config,
  anomaly_confidence_filter, cohort_distributions, distribution_blend, testing_overrides, is_active
) VALUES (
  '1.0.0',
  '{"signal_quality":0.25,"motion_inverse":0.20,"temporal_stability":0.20,"sensor_consistency":0.15,"lighting":0.10,"physiological_plausibility":0.10}',
  '{"reject":0.6,"soft":0.75}',
  '{"low":75,"moderate":40,"elevated":20}',
  '{"hr_pct":0.3,"hrv_inv_pct":0.3,"circadian":0.2,"activity":0.2}',
  '{"heartRate":{"delta_trigger":0.175},"hrv":{"delta_trigger":-0.25},"respiratoryRate":{"delta_trigger":0.20},"spo2":{"delta_trigger":-0.03},"systolicBp":{"delta_trigger":0.15},"diastolicBp":{"delta_trigger":0.15},"temperature":{"delta_trigger":0.02},"hemoglobin":{"delta_trigger":-0.10},"glucose":{"delta_trigger":0.20},"hba1c":{"delta_trigger":0.15},"cholesterol":{"delta_trigger":0.15}}',
  '{"delta_weight":0.5,"z_weight":0.5}',
  '[{"name":"cardio_stress","signals":["hr_up","hrv_down"],"strength":"strong"},{"name":"respiratory_stress","signals":["hr_up","resp_up"],"strength":"strong"},{"name":"autonomic_disruption","signals":["hrv_down","circadian_disrupted"],"strength":"moderate"}]',
  '{"sustained_count":3,"drift_window_scans":10,"drift_min_trend":0.05}',
  '{"scan_count":7,"min_confidence":0.7}',
  '{"min_confidence":0.65}',
  '{}',
  '{"synthetic":0.7,"real":0.3}',
  '{"lower_spike_factor":0.5,"log_all":true}',
  true
);
