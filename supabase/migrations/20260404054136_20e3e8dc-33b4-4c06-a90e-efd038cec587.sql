
CREATE TABLE public.acuvital_synthetic_nce_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  run_id UUID NOT NULL REFERENCES public.acuvital_synthetic_pipeline_runs(id) ON DELETE CASCADE,
  batch_index INTEGER NOT NULL,
  nce_outputs JSONB NOT NULL,
  record_count INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.acuvital_synthetic_nce_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view NCE data from their pipeline runs"
  ON public.acuvital_synthetic_nce_data
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.acuvital_synthetic_pipeline_runs r
      WHERE r.id = run_id AND r.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert NCE data for their pipeline runs"
  ON public.acuvital_synthetic_nce_data
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.acuvital_synthetic_pipeline_runs r
      WHERE r.id = run_id AND r.user_id = auth.uid()
    )
  );

CREATE INDEX idx_acuvital_synthetic_nce_data_run_id ON public.acuvital_synthetic_nce_data(run_id);
