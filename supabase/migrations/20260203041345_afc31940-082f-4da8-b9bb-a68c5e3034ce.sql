-- Phenotype Injection Jobs Table for Automated Phenotype Remediation
-- Tracks progress of injecting missing vascularCompliance labels into existing synthetic data

CREATE TABLE acuvital_phenotype_injection_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL,
  user_id UUID NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'validation_failed')),
  total_batches INTEGER DEFAULT 0,
  current_batch INTEGER DEFAULT 0,
  records_processed INTEGER DEFAULT 0,
  distribution JSONB DEFAULT '{"low": 0, "medium": 0, "high": 0}',
  validation_result JSONB DEFAULT NULL,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  error_message TEXT,
  last_heartbeat TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS Policies
ALTER TABLE acuvital_phenotype_injection_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own injection jobs"
  ON acuvital_phenotype_injection_jobs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own injection jobs"
  ON acuvital_phenotype_injection_jobs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own injection jobs"
  ON acuvital_phenotype_injection_jobs FOR UPDATE
  USING (auth.uid() = user_id);

-- Index for faster lookups by run_id
CREATE INDEX idx_phenotype_injection_jobs_run_id ON acuvital_phenotype_injection_jobs(run_id);
CREATE INDEX idx_phenotype_injection_jobs_status ON acuvital_phenotype_injection_jobs(status);