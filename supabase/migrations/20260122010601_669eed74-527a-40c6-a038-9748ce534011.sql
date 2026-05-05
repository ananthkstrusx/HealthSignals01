-- Create table for forecast physician validation workflow
CREATE TABLE public.forecast_physician_validations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL,
  forecast_generated_at TIMESTAMPTZ NOT NULL,
  horizon_hours INTEGER NOT NULL,
  watch_points JSONB,
  key_drivers JSONB,
  prediction_text TEXT,
  risk_level TEXT,
  confidence NUMERIC,
  
  -- Validation status
  validation_status TEXT NOT NULL DEFAULT 'pending' CHECK (validation_status IN ('pending', 'approved', 'rejected', 'modified')),
  validated_by UUID REFERENCES auth.users(id),
  validated_at TIMESTAMPTZ,
  validation_notes TEXT,
  
  -- If physician modifies the AI output
  modified_watch_points JSONB,
  modified_key_drivers JSONB,
  modified_prediction_text TEXT,
  modified_risk_level TEXT,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  -- Unique constraint per patient/horizon/forecast time
  UNIQUE(patient_id, forecast_generated_at, horizon_hours)
);

-- Enable RLS
ALTER TABLE public.forecast_physician_validations ENABLE ROW LEVEL SECURITY;

-- Policies for healthcare providers to validate
CREATE POLICY "Healthcare providers can view all validations"
  ON public.forecast_physician_validations
  FOR SELECT
  USING (true);

CREATE POLICY "Healthcare providers can insert validations"
  ON public.forecast_physician_validations
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Healthcare providers can update validations"
  ON public.forecast_physician_validations
  FOR UPDATE
  USING (true);

-- Index for efficient lookups
CREATE INDEX idx_forecast_validations_patient ON public.forecast_physician_validations(patient_id, forecast_generated_at DESC);
CREATE INDEX idx_forecast_validations_status ON public.forecast_physician_validations(validation_status);

-- Add trigger for updated_at
CREATE TRIGGER update_forecast_validations_updated_at
  BEFORE UPDATE ON public.forecast_physician_validations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();