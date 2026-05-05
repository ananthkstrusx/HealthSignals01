
-- SECURITY DEFINER function to upsert rPPG batches bypassing RLS
-- Validates run ownership server-side before writing
CREATE OR REPLACE FUNCTION public.upsert_rppg_batch(
  p_run_id UUID,
  p_batch_index INTEGER,
  p_rppg_outputs JSONB,
  p_record_count INTEGER
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Validate the authenticated user owns this run
  IF NOT EXISTS (
    SELECT 1 FROM acuvital_synthetic_pipeline_runs
    WHERE id = p_run_id AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Run not owned by authenticated user';
  END IF;

  -- Upsert the batch
  INSERT INTO acuvital_synthetic_rppg_data (run_id, batch_index, rppg_outputs, record_count)
  VALUES (p_run_id, p_batch_index, p_rppg_outputs, p_record_count)
  ON CONFLICT (run_id, batch_index)
  DO UPDATE SET rppg_outputs = EXCLUDED.rppg_outputs, record_count = EXCLUDED.record_count;

  RETURN TRUE;
END;
$$;

-- SECURITY DEFINER function to get authoritative rPPG record count
-- Uses SUM aggregate directly on the DB, no client-side pagination needed
CREATE OR REPLACE FUNCTION public.get_rppg_record_count(p_run_id UUID)
RETURNS BIGINT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(SUM(record_count), 0)::BIGINT
  FROM acuvital_synthetic_rppg_data
  WHERE run_id = p_run_id;
$$;

-- SECURITY DEFINER function to get last rPPG batch index
CREATE OR REPLACE FUNCTION public.get_rppg_last_batch_index(p_run_id UUID)
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(MAX(batch_index), -1)
  FROM acuvital_synthetic_rppg_data
  WHERE run_id = p_run_id;
$$;

-- SECURITY DEFINER function to check if a specific batch exists
CREATE OR REPLACE FUNCTION public.verify_rppg_batch_exists(p_run_id UUID, p_batch_index INTEGER)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM acuvital_synthetic_rppg_data
    WHERE run_id = p_run_id AND batch_index = p_batch_index
  );
$$;

-- SECURITY DEFINER function to get all module data counts for a run
CREATE OR REPLACE FUNCTION public.get_pipeline_data_counts(p_run_id UUID)
RETURNS TABLE(
  population_count BIGINT,
  ecg_count BIGINT,
  rppg_count BIGINT,
  bp_count BIGINT,
  circadian_count BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    (SELECT COALESCE(SUM(record_count), 0) FROM acuvital_synthetic_population_data WHERE run_id = p_run_id),
    (SELECT COALESCE(SUM(record_count), 0) FROM acuvital_synthetic_ecg_data WHERE run_id = p_run_id),
    (SELECT COALESCE(SUM(record_count), 0) FROM acuvital_synthetic_rppg_data WHERE run_id = p_run_id),
    (SELECT COALESCE(SUM(record_count), 0) FROM acuvital_synthetic_bp_data WHERE run_id = p_run_id),
    (SELECT COALESCE(SUM(record_count), 0) FROM acuvital_synthetic_circadian_data WHERE run_id = p_run_id);
$$;
