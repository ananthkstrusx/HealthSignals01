-- QA Twin Lab Governance Regression Memory
-- Version: 1.0.0
-- Purpose: Store regression memory snapshots for lab governance QA checks

CREATE TABLE IF NOT EXISTS public.qa_twin_lab_regression_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot_type TEXT NOT NULL CHECK (snapshot_type IN ('known_good', 'test_run', 'deployment')),
  governance_version TEXT NOT NULL,
  parameters JSONB NOT NULL,
  summary JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  run_id UUID,
  notes TEXT
);

-- Index for efficient lookups
CREATE INDEX idx_lab_regression_type_created 
  ON public.qa_twin_lab_regression_memory(snapshot_type, created_at DESC);

-- RLS
ALTER TABLE public.qa_twin_lab_regression_memory ENABLE ROW LEVEL SECURITY;

-- Policy: Admins can manage lab regression memory
CREATE POLICY "Admins can manage lab regression memory"
  ON public.qa_twin_lab_regression_memory
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.role IN ('super_user')
    )
  );

-- Comment for documentation
COMMENT ON TABLE public.qa_twin_lab_regression_memory IS 'QA Twin Lab Governance Regression Memory - Tracks baseline resolution, numeric display, and risk computation state for regression detection';