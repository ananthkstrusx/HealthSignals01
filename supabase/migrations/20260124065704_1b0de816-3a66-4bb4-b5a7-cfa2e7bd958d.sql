-- ============================================================================
-- ACUVITAL UNIFIED ANCHORS TABLE
-- Consolidates calibration data from all sources into single source of truth
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.acuvital_unified_anchors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Metric identification
  metric_type TEXT NOT NULL, -- e.g., 'heart_rate', 'blood_pressure_systolic', 'hemoglobin'
  metric_category TEXT NOT NULL CHECK (metric_category IN ('vital', 'metabolic', 'electrolyte', 'renal', 'composite')),
  
  -- The anchor value (most recent from all sources)
  anchor_value NUMERIC NOT NULL,
  anchor_unit TEXT NOT NULL,
  
  -- Provenance tracking
  source_type TEXT NOT NULL CHECK (source_type IN ('diagnostic', 'clinical', 'prescreening', 'user_calibration', 'scan')),
  source_table TEXT NOT NULL, -- Original table name
  source_record_id UUID,
  source_date TIMESTAMPTZ NOT NULL,
  
  -- Computed risk band (based on anchor)
  risk_band TEXT CHECK (risk_band IN ('Low', 'Moderate', 'Elevated', 'High', 'Indeterminate')),
  value_range TEXT, -- '100-120 mmHg'
  
  -- Metadata
  is_active BOOLEAN DEFAULT true,
  last_reconciled_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT unique_user_metric UNIQUE (user_id, metric_type)
);

-- Index for fast lookups
CREATE INDEX idx_unified_anchors_user_id ON public.acuvital_unified_anchors(user_id);
CREATE INDEX idx_unified_anchors_metric_type ON public.acuvital_unified_anchors(metric_type);
CREATE INDEX idx_unified_anchors_category ON public.acuvital_unified_anchors(metric_category);

-- Enable Row Level Security
ALTER TABLE public.acuvital_unified_anchors ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Users can only access their own anchors
CREATE POLICY "Users can view their own anchors"
  ON public.acuvital_unified_anchors
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own anchors"
  ON public.acuvital_unified_anchors
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own anchors"
  ON public.acuvital_unified_anchors
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own anchors"
  ON public.acuvital_unified_anchors
  FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_acuvital_unified_anchors_updated_at
  BEFORE UPDATE ON public.acuvital_unified_anchors
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();