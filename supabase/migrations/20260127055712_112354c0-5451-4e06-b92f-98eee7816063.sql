-- Create learned coefficients table for synthetic training to scan inference connection
CREATE TABLE acuvital_learned_coefficients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  pipeline_run_id UUID NOT NULL,
  coefficient_version TEXT NOT NULL,
  
  -- HR correction factors by demographic
  hr_correction_factors JSONB NOT NULL DEFAULT '{}',
  
  -- Blood pressure PTT coefficients
  bp_ptt_coefficients JSONB NOT NULL DEFAULT '{}',
  
  -- Confidence adjusters learned from fairness validation
  confidence_adjusters JSONB NOT NULL DEFAULT '{}',
  
  -- Demographic baseline adjustments
  demographic_adjustments JSONB NOT NULL DEFAULT '{}',
  
  -- Fairness validation results
  fairness_report JSONB,
  fairness_validated BOOLEAN NOT NULL DEFAULT FALSE,
  max_subgroup_delta NUMERIC,
  
  -- Deployment status
  is_active BOOLEAN DEFAULT FALSE,
  deployed_at TIMESTAMPTZ,
  deployed_by UUID,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Only one active coefficient set per user at a time
CREATE UNIQUE INDEX idx_active_coefficients ON acuvital_learned_coefficients (user_id) 
  WHERE is_active = true;

-- Index for looking up by pipeline run
CREATE INDEX idx_coefficients_run ON acuvital_learned_coefficients (pipeline_run_id);

-- Enable RLS
ALTER TABLE acuvital_learned_coefficients ENABLE ROW LEVEL SECURITY;

-- Users can manage their own coefficients
CREATE POLICY "Users can manage own coefficients"
  ON acuvital_learned_coefficients FOR ALL
  TO authenticated 
  USING (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_learned_coefficients_updated_at
  BEFORE UPDATE ON acuvital_learned_coefficients
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();