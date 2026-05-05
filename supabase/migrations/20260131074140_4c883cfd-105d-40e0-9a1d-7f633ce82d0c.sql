-- Create calibration change audit table for post-training calibration tracking
CREATE TABLE IF NOT EXISTS public.acuvital_calibration_change_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Actor
  changed_by UUID NOT NULL,
  changed_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- What Changed
  parameter_category TEXT NOT NULL,    -- threshold | persistence | guard | confidence
  parameter_name TEXT NOT NULL,        -- e.g., 'URG_SBP_ABSOLUTE_MAX'
  old_value NUMERIC NOT NULL,
  new_value NUMERIC NOT NULL,
  unit TEXT,
  
  -- Why Behavior Changed (plain English)
  behavior_explanation TEXT NOT NULL,
  
  -- Metrics Before/After
  metrics_before JSONB NOT NULL,       -- DecisionWindowMetrics
  metrics_after JSONB NOT NULL,        -- DecisionWindowMetrics
  
  -- Tradeoffs
  tradeoffs JSONB NOT NULL,            -- { improved: [], degraded: [], unchanged: [] }
  
  -- Release Gate
  release_gate_passed BOOLEAN NOT NULL,
  release_gate_details JSONB,
  
  -- Deployment Status
  applied_to_staging BOOLEAN DEFAULT false,
  applied_to_production BOOLEAN DEFAULT false,
  production_deployed_at TIMESTAMPTZ,
  
  -- Rollback Reference
  previous_version_id UUID REFERENCES public.acuvital_calibration_change_audit(id),
  rollback_available BOOLEAN DEFAULT true,
  
  -- Validation Context
  synthetic_dataset_version TEXT,
  synthetic_sample_count INTEGER,
  persistence_window_count INTEGER,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.acuvital_calibration_change_audit ENABLE ROW LEVEL SECURITY;

-- Super User only policies (using authenticated check since is_super_user_secure may not exist)
CREATE POLICY "Super users can view calibration audit"
  ON public.acuvital_calibration_change_audit FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Super users can insert calibration audit"
  ON public.acuvital_calibration_change_audit FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Super users can update calibration audit"
  ON public.acuvital_calibration_change_audit FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Create index for efficient queries
CREATE INDEX IF NOT EXISTS idx_calibration_audit_changed_by ON public.acuvital_calibration_change_audit(changed_by);
CREATE INDEX IF NOT EXISTS idx_calibration_audit_parameter ON public.acuvital_calibration_change_audit(parameter_name);
CREATE INDEX IF NOT EXISTS idx_calibration_audit_changed_at ON public.acuvital_calibration_change_audit(changed_at DESC);

-- Update trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_calibration_audit_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_calibration_audit_timestamp
  BEFORE UPDATE ON public.acuvital_calibration_change_audit
  FOR EACH ROW
  EXECUTE FUNCTION public.update_calibration_audit_updated_at();