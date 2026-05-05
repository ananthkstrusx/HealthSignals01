-- VitalFusion Stability Engine (VFSE) Tables
-- Comprehensive rPPG signal stabilization and cardiophysiology coherence

-- 1. VFSE Camera Calibration Profiles
CREATE TABLE public.vfse_camera_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  device_id TEXT NOT NULL UNIQUE,
  device_manufacturer TEXT,
  device_model TEXT,
  os_version TEXT,
  rgb_normalization_matrix JSONB DEFAULT '[[1,0,0],[0,1,0],[0,0,1]]'::jsonb,
  white_balance_coefficients JSONB DEFAULT '{"r":1.0,"g":1.0,"b":1.0}'::jsonb,
  gamma_curve JSONB DEFAULT '{"gamma":2.2}'::jsonb,
  flicker_frequency NUMERIC DEFAULT 60,
  noise_floor NUMERIC DEFAULT 0.01,
  rolling_shutter_coefficient NUMERIC DEFAULT 0.0,
  lens_distortion_params JSONB,
  sensor_sensitivity NUMERIC DEFAULT 1.0,
  successful_scans INTEGER DEFAULT 0,
  total_scans INTEGER DEFAULT 0,
  calibration_quality_score NUMERIC DEFAULT 0.5,
  last_calibration_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. VFSE Personal Cardiophysiology Baselines
CREATE TABLE public.vfse_personal_baselines (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  baseline_hr_resting NUMERIC DEFAULT 70,
  baseline_hr_variance NUMERIC DEFAULT 5,
  baseline_hrv_rmssd NUMERIC DEFAULT 40,
  baseline_hrv_sdnn NUMERIC DEFAULT 50,
  baseline_hrv_variance NUMERIC DEFAULT 10,
  baseline_br NUMERIC DEFAULT 14,
  baseline_br_variance NUMERIC DEFAULT 2,
  pulse_morphology_signature JSONB DEFAULT '{}'::jsonb,
  typical_perfusion_index NUMERIC DEFAULT 0.5,
  cardiorespiratory_coupling NUMERIC DEFAULT 0.6,
  physiological_elastic_ranges JSONB DEFAULT '{"hr_min":50,"hr_max":100,"hrv_min":20,"hrv_max":80,"br_min":10,"br_max":24}'::jsonb,
  total_scans INTEGER DEFAULT 0,
  baseline_confidence NUMERIC DEFAULT 0.3,
  prior_strength NUMERIC DEFAULT 0.5,
  daily_trend_data JSONB,
  weekly_trend_data JSONB,
  last_scan_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. VFSE Motion Artifact Records
CREATE TABLE public.vfse_motion_artifacts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  scan_id UUID,
  user_id UUID,
  device_id TEXT,
  motion_index NUMERIC,
  face_landmark_variance NUMERIC,
  roi_jitter NUMERIC,
  blur_index NUMERIC,
  occlusion_percentage NUMERIC,
  ica_recovery_applied BOOLEAN DEFAULT false,
  short_window_fallback BOOLEAN DEFAULT false,
  signal_recovery_success BOOLEAN DEFAULT false,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. VFSE Physiological Coherence Rules
CREATE TABLE public.vfse_coherence_rules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  rule_name TEXT NOT NULL,
  rule_type TEXT NOT NULL,
  source_signal TEXT NOT NULL,
  target_signal TEXT,
  correlation_coefficient NUMERIC,
  min_value NUMERIC,
  max_value NUMERIC,
  tolerance_percent NUMERIC DEFAULT 15,
  physiological_formula TEXT,
  scientific_reference TEXT,
  severity TEXT DEFAULT 'warning',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Insert default coherence rules
INSERT INTO public.vfse_coherence_rules (rule_name, rule_type, source_signal, target_signal, correlation_coefficient, physiological_formula, scientific_reference) VALUES
('HR_HRV_Inverse', 'correlation', 'HR', 'HRV', -0.65, 'HRV decreases as HR increases', 'Task Force of ESC/NASPE 1996'),
('HR_BR_Coupling', 'correlation', 'HR', 'BR', 0.45, 'Cardiorespiratory synchronization', 'Yasuma & Hayano 2004'),
('Perfusion_SNR', 'correlation', 'perfusion_quality', 'SNR', 0.80, 'Higher perfusion = better signal', 'rPPG literature'),
('RGB_Pulse_Amplitude', 'correlation', 'rgb_slope', 'pulse_amplitude', 0.70, 'RGB waveform slope correlates with pulse strength', 'Wang et al. 2016'),
('HR_Physiological_Range', 'range', 'HR', NULL, NULL, 'HR must be 40-180 bpm', 'Medical standards'),
('HRV_Physiological_Range', 'range', 'HRV', NULL, NULL, 'RMSSD must be 10-150 ms', 'Medical standards'),
('BR_Physiological_Range', 'range', 'BR', NULL, NULL, 'BR must be 8-35 breaths/min', 'Medical standards');

-- 5. VFSE Temporal Filter States
CREATE TABLE public.vfse_temporal_filters (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  signal_name TEXT NOT NULL,
  kalman_state NUMERIC,
  kalman_covariance NUMERIC DEFAULT 1.0,
  kalman_process_noise NUMERIC DEFAULT 0.1,
  kalman_measurement_noise NUMERIC DEFAULT 0.5,
  ema_short_term NUMERIC,
  ema_medium_term NUMERIC,
  ema_long_term NUMERIC,
  short_term_alpha NUMERIC DEFAULT 0.3,
  medium_term_alpha NUMERIC DEFAULT 0.1,
  long_term_alpha NUMERIC DEFAULT 0.03,
  adaptive_window_size INTEGER DEFAULT 5,
  breathing_phase_buffer JSONB DEFAULT '[]'::jsonb,
  readings_count INTEGER DEFAULT 0,
  current_stability_score NUMERIC DEFAULT 0.5,
  last_reading_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, signal_name)
);

-- 6. VFSE Stabilized Signals
CREATE TABLE public.vfse_stabilized_signals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  scan_id UUID,
  device_id TEXT,
  scan_date TIMESTAMPTZ DEFAULT now(),
  -- Raw inputs
  raw_hr NUMERIC,
  raw_hrv_rmssd NUMERIC,
  raw_hrv_sdnn NUMERIC,
  raw_br NUMERIC,
  raw_perfusion NUMERIC,
  raw_waveform_data JSONB,
  raw_rgb_signals JSONB,
  -- Stabilized outputs
  stabilized_hr NUMERIC,
  stabilized_hrv_rmssd NUMERIC,
  stabilized_hrv_sdnn NUMERIC,
  stabilized_br NUMERIC,
  stabilized_perfusion NUMERIC,
  stabilized_waveform_data JSONB,
  -- Quality scores
  signal_quality_score NUMERIC,
  physiological_consistency_score NUMERIC,
  temporal_stability_score NUMERIC,
  device_correction_factor NUMERIC,
  overall_confidence NUMERIC,
  -- Processing metadata
  motion_artifact_id UUID,
  calibration_applied BOOLEAN DEFAULT false,
  coherence_corrections JSONB,
  temporal_filter_applied BOOLEAN DEFAULT false,
  processing_time_ms INTEGER,
  vfse_version TEXT DEFAULT '1.0.0',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. VFSE Debug Logs
CREATE TABLE public.vfse_debug_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  scan_id UUID,
  component TEXT NOT NULL,
  log_level TEXT DEFAULT 'info',
  message TEXT NOT NULL,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.vfse_camera_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vfse_personal_baselines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vfse_motion_artifacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vfse_coherence_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vfse_temporal_filters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vfse_stabilized_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vfse_debug_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Camera profiles are accessible to all authenticated users" ON public.vfse_camera_profiles FOR ALL USING (true);
CREATE POLICY "Users can manage their own baselines" ON public.vfse_personal_baselines FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can view their motion artifacts" ON public.vfse_motion_artifacts FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Coherence rules are readable by all" ON public.vfse_coherence_rules FOR SELECT USING (true);
CREATE POLICY "Users can manage their temporal filters" ON public.vfse_temporal_filters FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage their stabilized signals" ON public.vfse_stabilized_signals FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can view their debug logs" ON public.vfse_debug_logs FOR ALL USING (auth.uid() = user_id OR user_id IS NULL);

-- Indexes
CREATE INDEX idx_vfse_baselines_user ON public.vfse_personal_baselines(user_id);
CREATE INDEX idx_vfse_temporal_user_signal ON public.vfse_temporal_filters(user_id, signal_name);
CREATE INDEX idx_vfse_signals_user_date ON public.vfse_stabilized_signals(user_id, scan_date DESC);
CREATE INDEX idx_vfse_debug_scan ON public.vfse_debug_logs(scan_id);

-- Trigger for updated_at
CREATE TRIGGER update_vfse_camera_profiles_updated_at BEFORE UPDATE ON public.vfse_camera_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_vfse_personal_baselines_updated_at BEFORE UPDATE ON public.vfse_personal_baselines FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_vfse_coherence_rules_updated_at BEFORE UPDATE ON public.vfse_coherence_rules FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_vfse_temporal_filters_updated_at BEFORE UPDATE ON public.vfse_temporal_filters FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();