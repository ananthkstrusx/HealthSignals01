-- Add AI interpretation consent flag to acuvital_consents
ALTER TABLE acuvital_consents 
ADD COLUMN IF NOT EXISTS allow_ai_interpretation BOOLEAN DEFAULT true;

-- Create AI audit log table for compliance
CREATE TABLE IF NOT EXISTS acuvital_ai_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  patient_id UUID NOT NULL,
  viewer_id UUID NOT NULL,
  viewer_role TEXT NOT NULL,
  consent_id UUID REFERENCES acuvital_consents(id),
  ai_allowed BOOLEAN NOT NULL,
  denial_reason TEXT,
  model_version TEXT,
  interpretation_type TEXT NOT NULL, -- 'patient' | 'physician'
  confidence_level TEXT,
  flagged_items TEXT[],
  input_vitals_summary JSONB,
  time_window_start TIMESTAMPTZ,
  time_window_end TIMESTAMPTZ,
  readings_count INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE acuvital_ai_audit ENABLE ROW LEVEL SECURITY;

-- Patients can view their own AI audit trail
CREATE POLICY "patients_view_own_ai_audit" ON acuvital_ai_audit
  FOR SELECT TO authenticated
  USING (auth.uid() = patient_id);

-- Viewers can see their own AI generation events
CREATE POLICY "viewers_view_own_ai_events" ON acuvital_ai_audit
  FOR SELECT TO authenticated
  USING (auth.uid() = viewer_id);

-- System can insert audit logs
CREATE POLICY "system_insert_ai_audit" ON acuvital_ai_audit
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_ai_audit_patient ON acuvital_ai_audit(patient_id);
CREATE INDEX IF NOT EXISTS idx_ai_audit_viewer ON acuvital_ai_audit(viewer_id);
CREATE INDEX IF NOT EXISTS idx_ai_audit_timestamp ON acuvital_ai_audit(timestamp DESC);

-- Add comment for documentation
COMMENT ON TABLE acuvital_ai_audit IS 'Immutable audit log for AI interpretation events - HIPAA/PDPA compliance';