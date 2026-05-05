-- Vital Baseline & Stability Engine (VBSE) Tables
-- Shared by ABSE (AI Biomarkers) and VFSE (VitalFusion)

-- 1. User Vital Baselines (Personal Physiology Profile)
CREATE TABLE public.vbse_user_vital_baselines (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  -- Heart Rate Baselines
  hr_resting_baseline NUMERIC DEFAULT 70,
  hr_resting_variance NUMERIC DEFAULT 5,
  hr_morning_avg NUMERIC DEFAULT 68,
  hr_evening_avg NUMERIC DEFAULT 72,
  hr_min_expected NUMERIC DEFAULT 50,
  hr_max_expected NUMERIC DEFAULT 100,
  -- HRV Baselines
  hrv_rmssd_baseline NUMERIC DEFAULT 40,
  hrv_sdnn_baseline NUMERIC DEFAULT 50,
  hrv_morning_avg NUMERIC DEFAULT 45,
  hrv_evening_avg NUMERIC DEFAULT 35,
  hrv_min_expected NUMERIC DEFAULT 15,
  hrv_max_expected NUMERIC DEFAULT 100,
  -- Breathing Rate Baselines
  br_resting_baseline NUMERIC DEFAULT 14,
  br_variance NUMERIC DEFAULT 2,
  br_min_expected NUMERIC DEFAULT 10,
  br_max_expected NUMERIC DEFAULT 24,
  -- Blood Pressure Proxy
  bp_systolic_proxy NUMERIC DEFAULT 120,
  bp_diastolic_proxy NUMERIC DEFAULT 80,
  bp_proxy_confidence NUMERIC DEFAULT 0.5,
  -- SpO2 Proxy
  spo2_baseline NUMERIC DEFAULT 98,
  spo2_min_expected NUMERIC DEFAULT 94,
  -- Stress & Fatigue
  stress_baseline NUMERIC DEFAULT 30,
  fatigue_baseline NUMERIC DEFAULT 25,
  -- Temperature Proxy
  temp_baseline NUMERIC DEFAULT 36.6,
  temp_variance NUMERIC DEFAULT 0.3,
  -- Perfusion
  perfusion_baseline NUMERIC DEFAULT 0.6,
  perfusion_min_expected NUMERIC DEFAULT 0.3,
  -- Pulse Morphology Signature
  pulse_morphology_signature JSONB DEFAULT '{}'::jsonb,
  typical_pulse_amplitude NUMERIC DEFAULT 0.5,
  typical_pulse_width NUMERIC DEFAULT 0.3,
  -- Rolling Averages
  rolling_7day_hr JSONB DEFAULT '[]'::jsonb,
  rolling_7day_hrv JSONB DEFAULT '[]'::jsonb,
  rolling_7day_br JSONB DEFAULT '[]'::jsonb,
  -- Metadata
  total_scans INTEGER DEFAULT 0,
  baseline_confidence NUMERIC DEFAULT 0.3,
  last_scan_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Cross-Signal Coherence Rules
CREATE TABLE public.vbse_coherence_rules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  rule_name TEXT NOT NULL,
  rule_type TEXT NOT NULL, -- 'coupling', 'range', 'constraint'
  primary_signal TEXT NOT NULL,
  secondary_signal TEXT,
  relationship TEXT, -- 'inverse', 'direct', 'proportional'
  coupling_coefficient NUMERIC DEFAULT 0.5,
  tolerance_percent NUMERIC DEFAULT 15,
  min_value NUMERIC,
  max_value NUMERIC,
  adjustment_weight NUMERIC DEFAULT 0.3,
  physiological_formula TEXT,
  scientific_reference TEXT,
  severity TEXT DEFAULT 'warning',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Insert default coherence rules
INSERT INTO public.vbse_coherence_rules (rule_name, rule_type, primary_signal, secondary_signal, relationship, coupling_coefficient, physiological_formula, scientific_reference) VALUES
('HR_HRV_Inverse', 'coupling', 'HR', 'HRV', 'inverse', -0.65, 'When HR increases, HRV must decrease proportionally', 'Task Force ESC/NASPE 1996'),
('HR_BR_Direct', 'coupling', 'HR', 'BR', 'direct', 0.35, 'High HR correlates with slightly elevated BR', 'Respiratory Sinus Arrhythmia'),
('Perfusion_SpO2', 'coupling', 'perfusion', 'SpO2', 'direct', 0.70, 'Poor perfusion degrades SpO2 proxy', 'Pulse Oximetry Principles'),
('Stress_HRV', 'coupling', 'stress', 'HRV', 'inverse', -0.55, 'High stress suppresses HRV', 'Thayer & Lane 2000'),
('Temp_HR', 'coupling', 'temperature', 'HR', 'direct', 0.25, 'Temperature rise increases HR 5-10 bpm', 'Cardiovascular Physiology'),
('BP_HR_Compensation', 'coupling', 'BP', 'HR', 'inverse', -0.20, 'BP increase causes mild HR compensation', 'Baroreceptor Reflex'),
('HR_Range', 'range', 'HR', NULL, NULL, NULL, 'HR must be 40-180 bpm', 'Medical Standards'),
('HRV_Range', 'range', 'HRV', NULL, NULL, NULL, 'HRV RMSSD must be 5-200 ms', 'Medical Standards'),
('BR_Range', 'range', 'BR', NULL, NULL, NULL, 'BR must be 6-40 breaths/min', 'Medical Standards'),
('SpO2_Range', 'range', 'SpO2', NULL, NULL, NULL, 'SpO2 must be 85-100%', 'Medical Standards'),
('HR_Jump_Limit', 'constraint', 'HR', NULL, NULL, NULL, 'HR cannot jump >5-6 bpm without motion', 'Stability Rule'),
('HRV_Jump_Limit', 'constraint', 'HRV', NULL, NULL, NULL, 'HRV cannot shift >15 ms without morphology change', 'Stability Rule'),
('BR_Jump_Limit', 'constraint', 'BR', NULL, NULL, NULL, 'BR cannot jump >3-4 breaths/min without motion', 'Stability Rule');

-- 3. Device Signal Profiles
CREATE TABLE public.vbse_device_signal_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  device_id TEXT NOT NULL UNIQUE,
  device_manufacturer TEXT,
  device_model TEXT,
  os_version TEXT,
  camera_fps NUMERIC DEFAULT 30,
  rolling_shutter_compensation NUMERIC DEFAULT 0.0,
  fps_br_correction_factor NUMERIC DEFAULT 1.0,
  pulse_amplitude_correction NUMERIC DEFAULT 1.0,
  bp_proxy_drift_correction NUMERIC DEFAULT 0.0,
  morphology_correction_map JSONB DEFAULT '{}'::jsonb,
  hr_variability_correction NUMERIC DEFAULT 1.0,
  calibration_quality NUMERIC DEFAULT 0.5,
  total_scans INTEGER DEFAULT 0,
  successful_scans INTEGER DEFAULT 0,
  last_calibration_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Temporal Filter States (per user per signal)
CREATE TABLE public.vbse_temporal_filters (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  signal_name TEXT NOT NULL,
  -- Kalman Filter State
  kalman_state NUMERIC,
  kalman_covariance NUMERIC DEFAULT 1.0,
  kalman_process_noise NUMERIC DEFAULT 0.1,
  kalman_measurement_noise NUMERIC DEFAULT 0.5,
  -- EMA States (short/medium/long)
  ema_short NUMERIC,
  ema_medium NUMERIC,
  ema_long NUMERIC,
  alpha_short NUMERIC DEFAULT 0.3,
  alpha_medium NUMERIC DEFAULT 0.1,
  alpha_long NUMERIC DEFAULT 0.03,
  -- Adaptive Window
  adaptive_window_size INTEGER DEFAULT 5,
  trend_direction TEXT DEFAULT 'stable',
  -- Previous Values
  previous_values JSONB DEFAULT '[]'::jsonb,
  readings_count INTEGER DEFAULT 0,
  last_reading_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, signal_name)
);

-- 5. Stabilized Vitals Output
CREATE TABLE public.vbse_stabilized_vitals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  scan_id UUID,
  source_service TEXT NOT NULL, -- 'ABSE' or 'VFSE'
  device_id TEXT,
  scan_date TIMESTAMPTZ DEFAULT now(),
  -- Raw Inputs
  raw_hr NUMERIC,
  raw_hrv NUMERIC,
  raw_br NUMERIC,
  raw_bp_proxy NUMERIC,
  raw_spo2_proxy NUMERIC,
  raw_stress NUMERIC,
  raw_fatigue NUMERIC,
  raw_temp NUMERIC,
  raw_perfusion NUMERIC,
  -- Stabilized Outputs
  stabilized_hr NUMERIC,
  stabilized_hrv NUMERIC,
  stabilized_br NUMERIC,
  stabilized_bp_proxy NUMERIC,
  stabilized_spo2_proxy NUMERIC,
  stabilized_stress_index NUMERIC,
  stabilized_fatigue_score NUMERIC,
  stabilized_temp_proxy NUMERIC,
  stabilized_perfusion_quality NUMERIC,
  -- Quality Scores
  coherence_score NUMERIC,
  stability_score NUMERIC,
  confidence_score NUMERIC,
  device_correction_applied BOOLEAN DEFAULT false,
  -- Processing Metadata
  coherence_corrections JSONB,
  temporal_corrections JSONB,
  environment_adjustments JSONB,
  processing_time_ms INTEGER,
  vbse_version TEXT DEFAULT '1.0.0',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. VBSE Debug Logs
CREATE TABLE public.vbse_debug_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  scan_id UUID,
  source_service TEXT,
  component TEXT NOT NULL,
  log_level TEXT DEFAULT 'info',
  message TEXT NOT NULL,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.vbse_user_vital_baselines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vbse_coherence_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vbse_device_signal_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vbse_temporal_filters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vbse_stabilized_vitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vbse_debug_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users manage their vital baselines" ON public.vbse_user_vital_baselines FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Coherence rules readable by all" ON public.vbse_coherence_rules FOR SELECT USING (true);
CREATE POLICY "Device profiles accessible to all" ON public.vbse_device_signal_profiles FOR ALL USING (true);
CREATE POLICY "Users manage their temporal filters" ON public.vbse_temporal_filters FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users manage their stabilized vitals" ON public.vbse_stabilized_vitals FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users view their debug logs" ON public.vbse_debug_logs FOR ALL USING (auth.uid() = user_id OR user_id IS NULL);

-- Indexes
CREATE INDEX idx_vbse_baselines_user ON public.vbse_user_vital_baselines(user_id);
CREATE INDEX idx_vbse_filters_user_signal ON public.vbse_temporal_filters(user_id, signal_name);
CREATE INDEX idx_vbse_vitals_user_date ON public.vbse_stabilized_vitals(user_id, scan_date DESC);
CREATE INDEX idx_vbse_vitals_source ON public.vbse_stabilized_vitals(source_service);
CREATE INDEX idx_vbse_debug_scan ON public.vbse_debug_logs(scan_id);

-- Triggers for updated_at
CREATE TRIGGER update_vbse_baselines_updated_at BEFORE UPDATE ON public.vbse_user_vital_baselines FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_vbse_device_profiles_updated_at BEFORE UPDATE ON public.vbse_device_signal_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_vbse_temporal_filters_updated_at BEFORE UPDATE ON public.vbse_temporal_filters FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();