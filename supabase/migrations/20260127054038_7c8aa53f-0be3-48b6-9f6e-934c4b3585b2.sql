-- Master pipeline run table
CREATE TABLE acuvital_synthetic_pipeline_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  run_name TEXT NOT NULL,
  seed INTEGER NOT NULL DEFAULT 42,
  target_count INTEGER NOT NULL DEFAULT 200000,
  schema_version TEXT NOT NULL DEFAULT '1.2',
  module_statuses JSONB NOT NULL DEFAULT '[]',
  fairness_report JSONB,
  validation_result JSONB,
  schema_locked BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Population data (batched storage)
CREATE TABLE acuvital_synthetic_population_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID REFERENCES acuvital_synthetic_pipeline_runs(id) ON DELETE CASCADE NOT NULL,
  batch_index INTEGER NOT NULL,
  individuals JSONB NOT NULL,
  record_count INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ECG ground truth and labels
CREATE TABLE acuvital_synthetic_ecg_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID REFERENCES acuvital_synthetic_pipeline_runs(id) ON DELETE CASCADE NOT NULL,
  batch_index INTEGER NOT NULL,
  ecg_ground_truth JSONB NOT NULL,
  ecg_labels JSONB NOT NULL,
  record_count INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- rPPG synthesis data
CREATE TABLE acuvital_synthetic_rppg_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID REFERENCES acuvital_synthetic_pipeline_runs(id) ON DELETE CASCADE NOT NULL,
  batch_index INTEGER NOT NULL,
  rppg_outputs JSONB NOT NULL,
  record_count INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- BP/Vascular data
CREATE TABLE acuvital_synthetic_bp_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID REFERENCES acuvital_synthetic_pipeline_runs(id) ON DELETE CASCADE NOT NULL,
  batch_index INTEGER NOT NULL,
  bp_outputs JSONB NOT NULL,
  record_count INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Circadian time series data
CREATE TABLE acuvital_synthetic_circadian_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID REFERENCES acuvital_synthetic_pipeline_runs(id) ON DELETE CASCADE NOT NULL,
  batch_index INTEGER NOT NULL,
  circadian_outputs JSONB NOT NULL,
  record_count INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE acuvital_synthetic_pipeline_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE acuvital_synthetic_population_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE acuvital_synthetic_ecg_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE acuvital_synthetic_rppg_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE acuvital_synthetic_bp_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE acuvital_synthetic_circadian_data ENABLE ROW LEVEL SECURITY;

-- RLS Policies for pipeline_runs (owner only)
CREATE POLICY "Users can manage own pipeline runs"
  ON acuvital_synthetic_pipeline_runs FOR ALL
  TO authenticated USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for population_data
CREATE POLICY "Users can manage own population data"
  ON acuvital_synthetic_population_data FOR ALL
  TO authenticated USING (
    run_id IN (SELECT id FROM acuvital_synthetic_pipeline_runs WHERE user_id = auth.uid())
  )
  WITH CHECK (
    run_id IN (SELECT id FROM acuvital_synthetic_pipeline_runs WHERE user_id = auth.uid())
  );

-- RLS Policies for ecg_data
CREATE POLICY "Users can manage own ecg data"
  ON acuvital_synthetic_ecg_data FOR ALL
  TO authenticated USING (
    run_id IN (SELECT id FROM acuvital_synthetic_pipeline_runs WHERE user_id = auth.uid())
  )
  WITH CHECK (
    run_id IN (SELECT id FROM acuvital_synthetic_pipeline_runs WHERE user_id = auth.uid())
  );

-- RLS Policies for rppg_data
CREATE POLICY "Users can manage own rppg data"
  ON acuvital_synthetic_rppg_data FOR ALL
  TO authenticated USING (
    run_id IN (SELECT id FROM acuvital_synthetic_pipeline_runs WHERE user_id = auth.uid())
  )
  WITH CHECK (
    run_id IN (SELECT id FROM acuvital_synthetic_pipeline_runs WHERE user_id = auth.uid())
  );

-- RLS Policies for bp_data
CREATE POLICY "Users can manage own bp data"
  ON acuvital_synthetic_bp_data FOR ALL
  TO authenticated USING (
    run_id IN (SELECT id FROM acuvital_synthetic_pipeline_runs WHERE user_id = auth.uid())
  )
  WITH CHECK (
    run_id IN (SELECT id FROM acuvital_synthetic_pipeline_runs WHERE user_id = auth.uid())
  );

-- RLS Policies for circadian_data
CREATE POLICY "Users can manage own circadian data"
  ON acuvital_synthetic_circadian_data FOR ALL
  TO authenticated USING (
    run_id IN (SELECT id FROM acuvital_synthetic_pipeline_runs WHERE user_id = auth.uid())
  )
  WITH CHECK (
    run_id IN (SELECT id FROM acuvital_synthetic_pipeline_runs WHERE user_id = auth.uid())
  );

-- Create indexes for performance
CREATE INDEX idx_synthetic_pipeline_runs_user_active ON acuvital_synthetic_pipeline_runs(user_id, is_active);
CREATE INDEX idx_synthetic_population_run ON acuvital_synthetic_population_data(run_id, batch_index);
CREATE INDEX idx_synthetic_ecg_run ON acuvital_synthetic_ecg_data(run_id, batch_index);
CREATE INDEX idx_synthetic_rppg_run ON acuvital_synthetic_rppg_data(run_id, batch_index);
CREATE INDEX idx_synthetic_bp_run ON acuvital_synthetic_bp_data(run_id, batch_index);
CREATE INDEX idx_synthetic_circadian_run ON acuvital_synthetic_circadian_data(run_id, batch_index);

-- Update trigger for updated_at
CREATE OR REPLACE FUNCTION update_synthetic_pipeline_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_synthetic_pipeline_updated_at
  BEFORE UPDATE ON acuvital_synthetic_pipeline_runs
  FOR EACH ROW
  EXECUTE FUNCTION update_synthetic_pipeline_updated_at();