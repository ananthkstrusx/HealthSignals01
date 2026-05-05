
-- 1. Create acuvital_coefficient_defaults table for DB-stored defaults (zero hard-coding)
CREATE TABLE IF NOT EXISTS public.acuvital_coefficient_defaults (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain TEXT NOT NULL UNIQUE,
  config JSONB NOT NULL,
  version TEXT NOT NULL DEFAULT '1.0.0',
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID
);

ALTER TABLE public.acuvital_coefficient_defaults ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read coefficient defaults"
  ON public.acuvital_coefficient_defaults FOR SELECT
  TO authenticated USING (true);

-- 2. Expand acuvital_learned_coefficients with new JSONB columns
ALTER TABLE public.acuvital_learned_coefficients
  ADD COLUMN IF NOT EXISTS metabolic_coefficients JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS spo2_coefficients JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS respiratory_coefficients JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS hrv_coefficients JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS rhythm_coefficients JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS cphi_weights JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS trajectory_thresholds JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS noise_profiles JSONB DEFAULT '{}';

-- 3. Seed default coefficient domains (moving hard-coded values to DB)
INSERT INTO public.acuvital_coefficient_defaults (domain, config, version) VALUES
('hr', '{
  "correction_factors": {
    "fitzpatrick": {"I": 1.0, "II": 1.0, "III": 1.0, "IV": 1.0, "V": 1.0, "VI": 1.0},
    "age": {"young": 1.0, "middle": 1.0, "senior": 1.0},
    "gender": {"male": 1.0, "female": 1.0}
  }
}'::jsonb, '1.0.0'),

('bp', '{
  "systolic_base": 95,
  "systolic_factor": 15,
  "diastolic_base": 60,
  "diastolic_factor": 8
}'::jsonb, '1.0.0'),

('confidence', '{
  "sqi_weight": 0.9,
  "anchor_weight": 0.6,
  "demographic_weight": 0.15,
  "coherence_bonus": 0.05
}'::jsonb, '1.0.0'),

('demographic', '{
  "ethnicity": {},
  "bmi": {
    "underweight": {"bp_offset": -3, "metabolic_factor": 0.95},
    "normal": {"bp_offset": 0, "metabolic_factor": 1.0},
    "overweight": {"bp_offset": 3, "metabolic_factor": 1.05},
    "obese": {"bp_offset": 6, "metabolic_factor": 1.12}
  }
}'::jsonb, '1.0.0'),

('metabolic', '{
  "hemoglobin_od_scale": 8.0,
  "hemoglobin_base": 10.0,
  "hemoglobin_gender_factor_male": 1.08,
  "hemoglobin_gender_factor_female": 1.0,
  "hba1c_base": 5.0,
  "hba1c_variance_scale": 2.0,
  "glucose_base": 90.0,
  "glucose_hrv_weight": 30.0,
  "glucose_spectral_weight": 50.0,
  "cholesterol_base": 150.0,
  "cholesterol_scatter_scale": 50.0
}'::jsonb, '1.0.0'),

('spo2', '{
  "ratio_intercept": 110.0,
  "ratio_slope": -20.0,
  "fitzpatrick_corrections": {"I": 0.0, "II": 0.0, "III": -0.2, "IV": -0.4, "V": -0.6, "VI": -0.8}
}'::jsonb, '1.0.0'),

('respiratory', '{
  "crossing_scale": 1.0,
  "slow_component_weight": 1.0,
  "anchor_weight": 0.55
}'::jsonb, '1.0.0'),

('hrv', '{
  "rmssd_scale": 1.0,
  "sdnn_correction": 1.0,
  "min_rr_intervals": 5
}'::jsonb, '1.0.0'),

('rhythm', '{
  "ibi_jitter_normal": 40,
  "ibi_jitter_irregular": 120,
  "ibi_jitter_afib": 250,
  "afib_base_iri": 800,
  "afib_base_range": 300,
  "afib_threshold": 0.75,
  "irregularity_threshold": 0.50,
  "waveform_noise_normal": 0,
  "waveform_noise_irregular": 10,
  "waveform_noise_afib": 20,
  "confidence_weights": {"modelProbability": 0.5, "signalQuality": 0.3, "featureStability": 0.2}
}'::jsonb, '1.0.0'),

('cphi', '{
  "weights": {
    "stability": 0.25,
    "metabolic": 0.20,
    "autonomic": 0.20,
    "risk": 0.20,
    "baseline": 0.15
  },
  "reference_ranges": {
    "hr": {"mean": 72, "std": 12},
    "hrvSDNN": {"min": 20, "max": 120},
    "rr": {"mean": 16, "std": 4},
    "pulseAmp": {"min": 0.5, "max": 5.0},
    "perfusion": {"min": 0.1, "max": 2.0}
  },
  "vsi_weights": {"hrv": 0.4, "hr_deviation": 0.3, "rr_variability": 0.3},
  "mbi_weights": {"perfusion": 0.5, "hrv": 0.3, "pulse_amplitude": 0.2},
  "nrc_weights": {"coherence": 0.6, "respiration_coupling": 0.4}
}'::jsonb, '1.0.0'),

('trajectory', '{
  "hr_hard_delta": 25,
  "hr_soft_delta": 15,
  "sys_hard_delta": 25,
  "sys_soft_delta": 15,
  "dia_hard_delta": 18,
  "dia_soft_delta": 10,
  "confidence_bypass": 0.50
}'::jsonb, '1.0.0'),

('noise_profiles', '{
  "sensor_noise": {
    "pink_noise_amplitude": 0.005,
    "white_noise_floor": 0.002,
    "frequency_exponent": 1.0
  },
  "motion_artifact": {
    "frequency_min_hz": 0.5,
    "frequency_max_hz": 2.0,
    "base_amplitude": 0.03,
    "bmi_scale_factor": 0.01
  },
  "ambient_light": {
    "powerline_50hz_amplitude": 0.004,
    "powerline_60hz_amplitude": 0.004,
    "broadband_amplitude": 0.002
  },
  "respiratory_modulation": {
    "frequency_min_hz": 0.15,
    "frequency_max_hz": 0.4,
    "modulation_depth": 0.08
  },
  "hemodynamic_variation": {
    "mayer_wave_frequency_hz": 0.1,
    "mayer_wave_amplitude": 0.05
  },
  "skin_contact_drift": {
    "random_walk_scale": 0.001,
    "max_drift": 0.05
  }
}'::jsonb, '1.0.0')
ON CONFLICT (domain) DO NOTHING;
