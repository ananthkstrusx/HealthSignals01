-- ============================================================================
-- CLINICAL LAB BASELINE TABLE
-- EMR-Centric Single Source of Truth for 12 Lab-Anchored Parameters
-- Unified Lab Baseline Resolution System v1.0.0
-- ============================================================================

-- Create the clinical_lab_baseline table
CREATE TABLE public.clinical_lab_baseline (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Parameter identification (12 lab-anchored parameters)
  parameter TEXT NOT NULL CHECK (parameter IN (
    'HB', 'GLUCOSE', 'HBA1C', 'CHOLESTEROL',  -- Metabolic
    'NA', 'K', 'CL', 'CA', 'MG',               -- Electrolytes
    'CREATININE', 'BUN', 'EGFR'               -- Renal
  )),
  
  -- Reconciled value (the most recent VALID value)
  value NUMERIC NOT NULL,
  unit TEXT NOT NULL,
  
  -- Source tracking for EMR push and audit
  source_table TEXT NOT NULL CHECK (source_table IN (
    'laboratory_results',
    'blood_work',
    'health_prescreening',
    'manual_entry'
  )),
  source_record_id UUID, -- Reference to original record for traceability
  test_date DATE NOT NULL, -- Actual lab test date
  
  -- Validation state
  is_valid BOOLEAN DEFAULT true,
  validation_notes TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- One entry per user per parameter (UPSERT pattern)
  UNIQUE(user_id, parameter)
);

-- Performance indexes
CREATE INDEX idx_clinical_lab_baseline_user ON public.clinical_lab_baseline(user_id);
CREATE INDEX idx_clinical_lab_baseline_param ON public.clinical_lab_baseline(parameter);
CREATE INDEX idx_clinical_lab_baseline_date ON public.clinical_lab_baseline(test_date DESC);

-- Enable Row Level Security
ALTER TABLE public.clinical_lab_baseline ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own lab baselines"
  ON public.clinical_lab_baseline FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own lab baselines"
  ON public.clinical_lab_baseline FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own lab baselines"
  ON public.clinical_lab_baseline FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own lab baselines"
  ON public.clinical_lab_baseline FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- LAB RECONCILIATION QUEUE TABLE
-- For tracking reconciliation jobs when new lab data is added
-- ============================================================================

CREATE TABLE public.lab_reconciliation_queue (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  triggered_by TEXT NOT NULL,
  triggered_at TIMESTAMPTZ DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed'))
);

-- Enable RLS
ALTER TABLE public.lab_reconciliation_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own queue entries"
  ON public.lab_reconciliation_queue FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own queue entries"
  ON public.lab_reconciliation_queue FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own queue entries"
  ON public.lab_reconciliation_queue FOR UPDATE
  USING (auth.uid() = user_id);

-- ============================================================================
-- TRIGGER FUNCTION TO QUEUE RECONCILIATION ON LAB DATA INSERT
-- ============================================================================

CREATE OR REPLACE FUNCTION queue_lab_reconciliation()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert or update reconciliation queue entry
  INSERT INTO public.lab_reconciliation_queue (user_id, triggered_by, triggered_at, status)
  VALUES (NEW.user_id, TG_TABLE_NAME, NOW(), 'pending')
  ON CONFLICT (user_id) DO UPDATE SET 
    triggered_at = NOW(),
    triggered_by = TG_TABLE_NAME,
    status = 'pending';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- TRIGGER ON LABORATORY_RESULTS TO AUTO-QUEUE RECONCILIATION
-- ============================================================================

CREATE TRIGGER trg_reconcile_on_lab_insert
AFTER INSERT OR UPDATE ON public.laboratory_results
FOR EACH ROW EXECUTE FUNCTION queue_lab_reconciliation();

-- ============================================================================
-- AUTO-UPDATE TIMESTAMP TRIGGER
-- ============================================================================

CREATE OR REPLACE FUNCTION update_clinical_lab_baseline_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_clinical_lab_baseline_updated
BEFORE UPDATE ON public.clinical_lab_baseline
FOR EACH ROW EXECUTE FUNCTION update_clinical_lab_baseline_timestamp();