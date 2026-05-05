
-- CGL-Lite: Coefficient Governance Overlay configuration table
CREATE TABLE public.acuvital_cgl_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  config_version TEXT NOT NULL,
  adjustment_limits JSONB NOT NULL,
  confidence_thresholds JSONB NOT NULL,
  metric_category_map JSONB NOT NULL,
  region_biases JSONB NOT NULL DEFAULT '{}',
  phenotype_biases JSONB NOT NULL DEFAULT '{}',
  is_active BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Only one active config at a time
CREATE UNIQUE INDEX idx_active_cgl_config ON public.acuvital_cgl_config (is_active) WHERE is_active = true;

ALTER TABLE public.acuvital_cgl_config ENABLE ROW LEVEL SECURITY;

-- Authenticated users can read active config
CREATE POLICY "Authenticated users can read active CGL config"
  ON public.acuvital_cgl_config
  FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Seed initial active configuration
INSERT INTO public.acuvital_cgl_config (
  config_version,
  adjustment_limits,
  confidence_thresholds,
  metric_category_map,
  region_biases,
  phenotype_biases,
  is_active
) VALUES (
  'CGL-v1.0',
  '{
    "vitals": 0.05,
    "metabolic": 0.08,
    "renal": 0.06,
    "electrolyte": 0.07,
    "neuro": 0.06,
    "respiratory": 0.05,
    "circadian": 0.05
  }'::jsonb,
  '{
    "vitals": 0.70,
    "metabolic": 0.75,
    "renal": 0.72,
    "electrolyte": 0.72,
    "neuro": 0.72,
    "respiratory": 0.70,
    "circadian": 0.70
  }'::jsonb,
  '{
    "heartRate": "vitals",
    "systolicBp": "vitals",
    "diastolicBp": "vitals",
    "spo2": "vitals",
    "respiratoryRate": "respiratory",
    "hrv": "vitals",
    "temperature": "vitals",
    "hemoglobin": "metabolic",
    "glucose": "metabolic",
    "hba1c": "metabolic",
    "cholesterol": "metabolic"
  }'::jsonb,
  '{
    "india_high_temp": {"k_temp_bias": 0.03},
    "tropical_humid": {"k_spo2_bias": -0.01, "k_rr_bias": 0.02},
    "high_altitude": {"k_spo2_bias": -0.02, "k_hr_bias": 0.01}
  }'::jsonb,
  '{
    "high_fitzpatrick": {"k_skin_gain": 0.04, "k_spo2_correction": 0.02},
    "low_fitzpatrick": {"k_skin_gain": -0.01},
    "high_bmi": {"k_metabolic_bias": 0.03},
    "senior_age": {"k_hr_bias": -0.02, "k_bp_bias": 0.03}
  }'::jsonb,
  true
);
