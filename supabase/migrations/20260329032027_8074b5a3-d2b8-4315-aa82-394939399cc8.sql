
CREATE TABLE public.fairness_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID REFERENCES public.acuvital_synthetic_pipeline_runs(id) ON DELETE CASCADE,
  model_version TEXT NOT NULL,
  metric TEXT NOT NULL,
  group_axis TEXT NOT NULL,
  group_a TEXT,
  group_b TEXT,
  delta DOUBLE PRECISION NOT NULL,
  threshold DOUBLE PRECISION NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PASS', 'WARN', 'FAIL')),
  notes TEXT,
  composite_score DOUBLE PRECISION,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.fairness_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view fairness logs for their runs"
  ON public.fairness_audit_logs
  FOR SELECT
  TO authenticated
  USING (
    run_id IN (
      SELECT id FROM public.acuvital_synthetic_pipeline_runs
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert fairness logs for their runs"
  ON public.fairness_audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    run_id IN (
      SELECT id FROM public.acuvital_synthetic_pipeline_runs
      WHERE user_id = auth.uid()
    )
  );

CREATE INDEX idx_fairness_audit_logs_run_id ON public.fairness_audit_logs(run_id);
CREATE INDEX idx_fairness_audit_logs_status ON public.fairness_audit_logs(status);
