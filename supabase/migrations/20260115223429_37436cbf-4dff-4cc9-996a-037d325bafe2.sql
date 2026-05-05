-- Create table to store fine-tuned ML coefficients for persistence
CREATE TABLE IF NOT EXISTS public.ml_fine_tuned_coefficients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version INTEGER NOT NULL DEFAULT 1,
  parameter_type TEXT NOT NULL, -- 'heartRate', 'spO2', 'systolicBP', etc.
  alpha NUMERIC NOT NULL,
  beta NUMERIC[] NOT NULL,
  gamma NUMERIC[] NOT NULL,
  fitzpatrick_adjustments JSONB DEFAULT '{}',
  training_samples_count INTEGER DEFAULT 0,
  accuracy_achieved NUMERIC,
  training_session_id TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  is_active BOOLEAN DEFAULT false,
  UNIQUE(parameter_type, version)
);

-- Create index for quick lookup of active coefficients
CREATE INDEX IF NOT EXISTS idx_ml_fine_tuned_coefficients_active 
ON public.ml_fine_tuned_coefficients(is_active, parameter_type) 
WHERE is_active = true;

-- Enable RLS
ALTER TABLE public.ml_fine_tuned_coefficients ENABLE ROW LEVEL SECURITY;

-- Only super_users can manage fine-tuned coefficients
CREATE POLICY "Super users can read fine-tuned coefficients"
ON public.ml_fine_tuned_coefficients
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_user'
  )
);

CREATE POLICY "Super users can insert fine-tuned coefficients"
ON public.ml_fine_tuned_coefficients
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_user'
  )
);

CREATE POLICY "Super users can update fine-tuned coefficients"
ON public.ml_fine_tuned_coefficients
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_user'
  )
);

-- Add comment for documentation
COMMENT ON TABLE public.ml_fine_tuned_coefficients IS 'Stores persisted ML model coefficients from fine-tuning sessions';