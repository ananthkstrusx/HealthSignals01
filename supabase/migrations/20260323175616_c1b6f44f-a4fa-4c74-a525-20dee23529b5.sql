-- Create CAAE calibrated config table
CREATE TABLE public.acuvital_caae_calibrated_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  is_active boolean DEFAULT true,
  config_version text NOT NULL,
  coefficient_clamp jsonb NOT NULL DEFAULT '{"min": 0.9, "max": 1.1}'::jsonb,
  confidence_gate numeric NOT NULL DEFAULT 0.6,
  output_deviation_epsilon numeric NOT NULL DEFAULT 0.15,
  learning_rate_cal numeric NOT NULL DEFAULT 0.001,
  synthetic_anchor_lambda numeric NOT NULL DEFAULT 10.0,
  system_dampening jsonb NOT NULL DEFAULT '{"vitals": 0.02, "respiratory": 0.03, "neuro": 0.05, "metabolic": 0.08, "renal": 0.08, "electrolytes": 0.03, "circadian": 0.10}'::jsonb,
  reconciliation_enabled boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.acuvital_caae_calibrated_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read CAAE calibrated config"
  ON public.acuvital_caae_calibrated_config
  FOR SELECT
  TO authenticated
  USING (true);

-- Add calibrated_mode_policy column to existing CGL config table
ALTER TABLE public.acuvital_cgl_config
  ADD COLUMN IF NOT EXISTS calibrated_mode_policy jsonb DEFAULT '{"enabled": false}'::jsonb;

-- Seed default config row
INSERT INTO public.acuvital_caae_calibrated_config (config_version, is_active)
VALUES ('CAAE-CAL-v1.0', true);