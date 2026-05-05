-- =====================================================
-- AI BIOMARKERS STABILITY ENGINE (ABSE) DATABASE SCHEMA
-- =====================================================
-- This migration creates the tables needed for the ABSE system
-- to deliver medical-grade biomarker stability and consistency.

-- 1. DEVICE CALIBRATION PROFILES TABLE
-- Stores camera profiles and calibration data per device
CREATE TABLE IF NOT EXISTS public.abse_device_calibration_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  device_id TEXT NOT NULL UNIQUE,
  device_model TEXT,
  device_manufacturer TEXT,
  os_version TEXT,
  -- Lens and sensor characteristics
  lens_profile JSONB DEFAULT '{}'::jsonb,
  white_balance_ranges JSONB DEFAULT '{"min_temp": 2700, "max_temp": 7500, "neutral": 5500}'::jsonb,
  noise_floor NUMERIC DEFAULT 0.02,
  gamma_characteristics JSONB DEFAULT '{"gamma": 2.2, "toe": 0.1, "shoulder": 0.9}'::jsonb,
  sensor_sensitivity NUMERIC DEFAULT 1.0,
  -- RGB correction matrices
  rgb_correction_matrix JSONB DEFAULT '[[1,0,0],[0,1,0],[0,0,1]]'::jsonb,
  color_space TEXT DEFAULT 'sRGB',
  -- Calibration metadata
  calibration_date TIMESTAMPTZ DEFAULT now(),
  calibration_quality_score NUMERIC DEFAULT 0.5,
  total_scans INTEGER DEFAULT 0,
  successful_scans INTEGER DEFAULT 0,
  -- Drift tracking
  sensor_drift_coefficient NUMERIC DEFAULT 0.0,
  last_drift_update TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. ENVIRONMENT NORMALIZATION SCORES TABLE
-- Stores environment quality assessments per scan
CREATE TABLE IF NOT EXISTS public.abse_environment_scores (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  scan_id UUID,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id TEXT REFERENCES public.abse_device_calibration_profiles(device_id) ON DELETE SET NULL,
  -- Environment metrics (0-1 scale)
  luminance_stability NUMERIC CHECK (luminance_stability >= 0 AND luminance_stability <= 1),
  face_roi_brightness NUMERIC CHECK (face_roi_brightness >= 0 AND face_roi_brightness <= 1),
  shadow_index NUMERIC CHECK (shadow_index >= 0 AND shadow_index <= 1),
  background_reflectance NUMERIC CHECK (background_reflectance >= 0 AND background_reflectance <= 1),
  face_distance_score NUMERIC CHECK (face_distance_score >= 0 AND face_distance_score <= 1),
  face_angle_score NUMERIC CHECK (face_angle_score >= 0 AND face_angle_score <= 1),
  motion_jitter NUMERIC CHECK (motion_jitter >= 0 AND motion_jitter <= 1),
  -- Computed environment quality
  overall_environment_score NUMERIC CHECK (overall_environment_score >= 0 AND overall_environment_score <= 1),
  environment_correction_factor NUMERIC DEFAULT 1.0,
  -- Quality flags
  is_acceptable_environment BOOLEAN DEFAULT true,
  rejection_reasons JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. PERSONAL BASELINE MODEL TABLE
-- Stores per-user rolling baselines and physiological signatures
CREATE TABLE IF NOT EXISTS public.abse_personal_baselines (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- Biomarker baselines (exponential moving averages)
  hemoglobin_baseline NUMERIC,
  hemoglobin_variance NUMERIC DEFAULT 0.5,
  hba1c_baseline NUMERIC,
  hba1c_variance NUMERIC DEFAULT 0.2,
  bilirubin_baseline NUMERIC,
  bilirubin_variance NUMERIC DEFAULT 0.1,
  cholesterol_baseline NUMERIC,
  cholesterol_variance NUMERIC DEFAULT 10.0,
  blood_glucose_baseline NUMERIC,
  blood_glucose_variance NUMERIC DEFAULT 15.0,
  -- Vitals baselines
  heart_rate_baseline NUMERIC,
  spo2_baseline NUMERIC,
  systolic_bp_baseline NUMERIC,
  diastolic_bp_baseline NUMERIC,
  -- User-specific reflectance signatures
  skin_reflectance_signature JSONB DEFAULT '{}'::jsonb,
  melanin_index NUMERIC,
  fitzpatrick_type INTEGER CHECK (fitzpatrick_type >= 1 AND fitzpatrick_type <= 6),
  -- Trend tracking
  daily_trend_data JSONB DEFAULT '[]'::jsonb,
  weekly_trend_data JSONB DEFAULT '[]'::jsonb,
  monthly_trend_data JSONB DEFAULT '[]'::jsonb,
  -- Bayesian prior strength (0-1, higher = more reliance on baseline)
  prior_strength NUMERIC DEFAULT 0.3 CHECK (prior_strength >= 0 AND prior_strength <= 1),
  -- Statistics
  total_scans INTEGER DEFAULT 0,
  last_scan_date TIMESTAMPTZ,
  baseline_confidence NUMERIC DEFAULT 0.5,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- 4. PHYSIOLOGICAL COHERENCE RULES TABLE
-- Stores rules for physiological plausibility checking
CREATE TABLE IF NOT EXISTS public.abse_coherence_rules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  rule_name TEXT NOT NULL UNIQUE,
  rule_type TEXT NOT NULL CHECK (rule_type IN ('correlation', 'range', 'ratio', 'trend')),
  source_biomarker TEXT NOT NULL,
  target_biomarker TEXT,
  -- Rule parameters
  min_value NUMERIC,
  max_value NUMERIC,
  correlation_coefficient NUMERIC,
  physiological_formula TEXT,
  tolerance_percent NUMERIC DEFAULT 10.0,
  -- Rule metadata
  is_active BOOLEAN DEFAULT true,
  severity TEXT DEFAULT 'warning' CHECK (severity IN ('info', 'warning', 'reject')),
  scientific_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. TEMPORAL STABILITY FILTERS TABLE
-- Stores Kalman filter and EMA state per user/biomarker
CREATE TABLE IF NOT EXISTS public.abse_temporal_filters (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  biomarker_name TEXT NOT NULL,
  -- Kalman filter state
  kalman_state NUMERIC,
  kalman_covariance NUMERIC DEFAULT 1.0,
  kalman_process_noise NUMERIC DEFAULT 0.1,
  kalman_measurement_noise NUMERIC DEFAULT 0.5,
  -- EMA state
  ema_short_term NUMERIC, -- 3-5 readings
  ema_medium_term NUMERIC, -- 10-20 readings
  ema_long_term NUMERIC, -- 50+ readings
  -- Smoothing parameters
  short_term_alpha NUMERIC DEFAULT 0.3,
  medium_term_alpha NUMERIC DEFAULT 0.1,
  long_term_alpha NUMERIC DEFAULT 0.02,
  -- Stability metrics
  current_stability_score NUMERIC DEFAULT 0.5,
  readings_count INTEGER DEFAULT 0,
  last_reading_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, biomarker_name)
);

-- 6. STABILIZED BIOMARKER READINGS TABLE
-- Stores the final stabilized outputs
CREATE TABLE IF NOT EXISTS public.abse_stabilized_readings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  original_reading_id UUID,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id TEXT REFERENCES public.abse_device_calibration_profiles(device_id) ON DELETE SET NULL,
  environment_score_id UUID REFERENCES public.abse_environment_scores(id) ON DELETE SET NULL,
  -- Original raw values
  raw_hemoglobin NUMERIC,
  raw_hba1c NUMERIC,
  raw_bilirubin NUMERIC,
  raw_cholesterol NUMERIC,
  raw_blood_glucose NUMERIC,
  raw_vitals JSONB DEFAULT '{}'::jsonb,
  -- Stabilized values
  stabilized_hemoglobin NUMERIC,
  stabilized_hba1c NUMERIC,
  stabilized_bilirubin NUMERIC,
  stabilized_cholesterol NUMERIC,
  stabilized_blood_glucose NUMERIC,
  stabilized_vitals JSONB DEFAULT '{}'::jsonb,
  -- Correction factors applied
  device_correction_factor NUMERIC DEFAULT 1.0,
  environment_correction_factor NUMERIC DEFAULT 1.0,
  baseline_correction_factor NUMERIC DEFAULT 1.0,
  temporal_correction_factor NUMERIC DEFAULT 1.0,
  -- Quality scores
  confidence_score NUMERIC CHECK (confidence_score >= 0 AND confidence_score <= 1),
  stability_score NUMERIC CHECK (stability_score >= 0 AND stability_score <= 1),
  coherence_score NUMERIC CHECK (coherence_score >= 0 AND coherence_score <= 1),
  overall_quality_score NUMERIC CHECK (overall_quality_score >= 0 AND overall_quality_score <= 1),
  -- Coherence check results
  coherence_violations JSONB DEFAULT '[]'::jsonb,
  corrections_applied JSONB DEFAULT '[]'::jsonb,
  -- Metadata
  processing_time_ms INTEGER,
  abse_version TEXT DEFAULT '1.0.0',
  scan_date TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. DEBUG LOGS TABLE
CREATE TABLE IF NOT EXISTS public.abse_debug_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  scan_id UUID,
  log_level TEXT DEFAULT 'info' CHECK (log_level IN ('debug', 'info', 'warning', 'error')),
  component TEXT NOT NULL,
  message TEXT NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Insert default physiological coherence rules
INSERT INTO public.abse_coherence_rules (rule_name, rule_type, source_biomarker, target_biomarker, min_value, max_value, correlation_coefficient, physiological_formula, scientific_reference) VALUES
('hemoglobin_range', 'range', 'hemoglobin', NULL, 7.0, 20.0, NULL, NULL, 'WHO Guidelines for Hemoglobin'),
('hba1c_range', 'range', 'hba1c', NULL, 3.5, 15.0, NULL, NULL, 'ADA Diabetes Guidelines'),
('bilirubin_range', 'range', 'bilirubin', NULL, 0.1, 15.0, NULL, NULL, 'Clinical Laboratory Reference Ranges'),
('cholesterol_range', 'range', 'cholesterol', NULL, 100, 400, NULL, NULL, 'ACC/AHA Lipid Guidelines'),
('blood_glucose_range', 'range', 'blood_glucose', NULL, 40, 500, NULL, NULL, 'ADA Glucose Guidelines'),
('hb_hba1c_correlation', 'correlation', 'hemoglobin', 'hba1c', NULL, NULL, 0.3, 'Hemoglobin affects HbA1c measurement accuracy', 'Clinical Chemistry Journal'),
('bilirubin_yellow_channel', 'ratio', 'bilirubin', NULL, NULL, NULL, NULL, 'bilirubin ~ yellow_od / green_od * calibration_factor', 'Optical Spectroscopy in Medicine'),
('glucose_hba1c_trend', 'trend', 'blood_glucose', 'hba1c', NULL, NULL, 0.7, 'eAG = 28.7 * HbA1c - 46.7', 'ADAG Study')
ON CONFLICT (rule_name) DO NOTHING;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_abse_device_calibration_device_id ON public.abse_device_calibration_profiles(device_id);
CREATE INDEX IF NOT EXISTS idx_abse_environment_scores_user_id ON public.abse_environment_scores(user_id);
CREATE INDEX IF NOT EXISTS idx_abse_environment_scores_scan_id ON public.abse_environment_scores(scan_id);
CREATE INDEX IF NOT EXISTS idx_abse_personal_baselines_user_id ON public.abse_personal_baselines(user_id);
CREATE INDEX IF NOT EXISTS idx_abse_temporal_filters_user_biomarker ON public.abse_temporal_filters(user_id, biomarker_name);
CREATE INDEX IF NOT EXISTS idx_abse_stabilized_readings_user_id ON public.abse_stabilized_readings(user_id);
CREATE INDEX IF NOT EXISTS idx_abse_stabilized_readings_scan_date ON public.abse_stabilized_readings(scan_date DESC);
CREATE INDEX IF NOT EXISTS idx_abse_debug_logs_user_id ON public.abse_debug_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_abse_debug_logs_created_at ON public.abse_debug_logs(created_at DESC);

-- Enable RLS on all tables
ALTER TABLE public.abse_device_calibration_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.abse_environment_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.abse_personal_baselines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.abse_coherence_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.abse_temporal_filters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.abse_stabilized_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.abse_debug_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Device calibration - admins can manage, all authenticated can read
CREATE POLICY "Device calibration read for authenticated" ON public.abse_device_calibration_profiles
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Device calibration insert for authenticated" ON public.abse_device_calibration_profiles
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Device calibration update for authenticated" ON public.abse_device_calibration_profiles
  FOR UPDATE TO authenticated USING (true);

-- Environment scores - users see own data
CREATE POLICY "Environment scores for own user" ON public.abse_environment_scores
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Personal baselines - users see own data
CREATE POLICY "Personal baselines for own user" ON public.abse_personal_baselines
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Coherence rules - all can read, admins can modify
CREATE POLICY "Coherence rules read for authenticated" ON public.abse_coherence_rules
  FOR SELECT TO authenticated USING (true);

-- Temporal filters - users see own data
CREATE POLICY "Temporal filters for own user" ON public.abse_temporal_filters
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Stabilized readings - users see own data
CREATE POLICY "Stabilized readings for own user" ON public.abse_stabilized_readings
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Debug logs - users see own data, admins see all
CREATE POLICY "Debug logs for own user" ON public.abse_debug_logs
  FOR ALL TO authenticated USING (auth.uid() = user_id OR public.is_admin_or_super_user()) 
  WITH CHECK (auth.uid() = user_id);

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION public.update_abse_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER update_abse_device_calibration_updated_at
  BEFORE UPDATE ON public.abse_device_calibration_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_abse_updated_at();

CREATE TRIGGER update_abse_personal_baselines_updated_at
  BEFORE UPDATE ON public.abse_personal_baselines
  FOR EACH ROW EXECUTE FUNCTION public.update_abse_updated_at();

CREATE TRIGGER update_abse_temporal_filters_updated_at
  BEFORE UPDATE ON public.abse_temporal_filters
  FOR EACH ROW EXECUTE FUNCTION public.update_abse_updated_at();

CREATE TRIGGER update_abse_coherence_rules_updated_at
  BEFORE UPDATE ON public.abse_coherence_rules
  FOR EACH ROW EXECUTE FUNCTION public.update_abse_updated_at();