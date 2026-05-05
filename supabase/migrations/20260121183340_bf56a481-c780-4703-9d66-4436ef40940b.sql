-- ============================================================
-- PLLM (Proprietary Longitudinal Learning ML) Database Schema
-- Learning Plane - Completely Isolated from Clinical Operations
-- ============================================================

-- 1. Learning Artifacts Table (Primary Output)
CREATE TABLE public.pllm_learning_artifacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  twin_id UUID NOT NULL,
  artifact_type TEXT NOT NULL CHECK (artifact_type IN ('genomic', 'diagnostic', 'cancer', 'therapy', 'cross_domain', 'temporal', 'behavioral')),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  evidence_summary TEXT,
  data_sources JSONB DEFAULT '[]'::jsonb,
  time_window JSONB, -- { start: timestamp, end: timestamp }
  model_id TEXT NOT NULL,
  model_version TEXT NOT NULL,
  confidence_score NUMERIC(4,3) CHECK (confidence_score >= 0 AND confidence_score <= 1),
  stability_level TEXT CHECK (stability_level IN ('low', 'medium', 'high')),
  -- HARD CONSTRAINTS: Enforce non-operational binding
  operational_binding BOOLEAN DEFAULT false NOT NULL CHECK (operational_binding = false),
  is_advisory_only BOOLEAN DEFAULT true NOT NULL CHECK (is_advisory_only = true),
  is_ranked_recommendation BOOLEAN DEFAULT false NOT NULL CHECK (is_ranked_recommendation = false),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 2. Pattern Discoveries Table (Internal ML Patterns)
CREATE TABLE public.pllm_pattern_discoveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  twin_id UUID NOT NULL,
  pattern_type TEXT NOT NULL CHECK (pattern_type IN ('temporal_cluster', 'trajectory_similarity', 'change_point', 'lagged_correlation', 'cross_modal', 'phase_alignment')),
  pattern_confidence NUMERIC(4,3) CHECK (pattern_confidence >= 0 AND pattern_confidence <= 1),
  evidence_windows JSONB DEFAULT '[]'::jsonb,
  signal_sources JSONB DEFAULT '[]'::jsonb,
  supporting_data JSONB DEFAULT '{}'::jsonb,
  model_version TEXT NOT NULL,
  -- HARD CONSTRAINT: Internal only, never exposed operationally
  internal_only BOOLEAN DEFAULT true NOT NULL CHECK (internal_only = true),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 3. Hypotheses Table (Observational Only)
CREATE TABLE public.pllm_hypotheses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  twin_id UUID NOT NULL,
  artifact_id UUID REFERENCES public.pllm_learning_artifacts(id) ON DELETE CASCADE,
  hypothesis_type TEXT NOT NULL CHECK (hypothesis_type IN ('variant_response', 'biomarker_drift_toxicity', 'imaging_lab_precursor', 'temporal_association', 'cross_domain_correlation')),
  hypothesis_text TEXT NOT NULL,
  supporting_evidence JSONB DEFAULT '[]'::jsonb,
  confidence_score NUMERIC(4,3) CHECK (confidence_score >= 0 AND confidence_score <= 1),
  stability_level TEXT CHECK (stability_level IN ('low', 'medium', 'high')),
  -- HARD CONSTRAINT: Never ranked as recommendations
  is_ranked_recommendation BOOLEAN DEFAULT false NOT NULL CHECK (is_ranked_recommendation = false),
  is_observational_only BOOLEAN DEFAULT true NOT NULL CHECK (is_observational_only = true),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 4. Temporal States Table (Internal Latent Vectors - Not Exposed)
CREATE TABLE public.pllm_temporal_states (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  twin_id UUID NOT NULL,
  state_vector JSONB NOT NULL, -- Latent longitudinal representation
  temporal_anchors JSONB DEFAULT '[]'::jsonb,
  phase_alignment JSONB DEFAULT '{}'::jsonb,
  event_density_encoding JSONB DEFAULT '{}'::jsonb,
  model_version TEXT NOT NULL,
  processing_metadata JSONB DEFAULT '{}'::jsonb,
  -- HARD CONSTRAINT: Never exposed outside PLLM
  is_internal_only BOOLEAN DEFAULT true NOT NULL CHECK (is_internal_only = true),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 5. Audit Logs Table (Immutable)
CREATE TABLE public.pllm_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL CHECK (event_type IN ('artifact_created', 'pattern_discovered', 'hypothesis_generated', 'snapshot_ingested', 'model_versioned', 'isolation_violation_blocked', 'forbidden_action_prevented')),
  artifact_id UUID REFERENCES public.pllm_learning_artifacts(id) ON DELETE SET NULL,
  model_version TEXT,
  operation TEXT NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  twin_id UUID,
  user_id UUID,
  -- HARD CONSTRAINT: Immutable
  is_immutable BOOLEAN DEFAULT true NOT NULL CHECK (is_immutable = true),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 6. Snapshot Ingestion Log (Read-Only Data Tracking)
CREATE TABLE public.pllm_snapshot_ingestion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  twin_id UUID NOT NULL,
  snapshot_type TEXT NOT NULL CHECK (snapshot_type IN ('diagnostics', 'ai_cancer', 'ai_genomics', 'therapy_timeline', 'outcome_summary', 'biomarker_series')),
  snapshot_hash TEXT NOT NULL, -- For deduplication
  data_version TEXT NOT NULL,
  time_range_start TIMESTAMPTZ,
  time_range_end TIMESTAMPTZ,
  record_count INTEGER DEFAULT 0,
  processing_status TEXT DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
  -- HARD CONSTRAINT: Read-only ingestion
  is_read_only BOOLEAN DEFAULT true NOT NULL CHECK (is_read_only = true),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  processed_at TIMESTAMPTZ
);

-- Enable RLS on all tables
ALTER TABLE public.pllm_learning_artifacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pllm_pattern_discoveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pllm_hypotheses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pllm_temporal_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pllm_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pllm_snapshot_ingestion ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Read-only for authenticated users on artifacts/hypotheses
-- Pattern discoveries and temporal states are internal-only (no UI access)

-- Learning Artifacts: SELECT for authenticated users
CREATE POLICY "Authenticated users can view learning artifacts"
  ON public.pllm_learning_artifacts
  FOR SELECT
  TO authenticated
  USING (true);

-- Hypotheses: SELECT for authenticated users
CREATE POLICY "Authenticated users can view hypotheses"
  ON public.pllm_hypotheses
  FOR SELECT
  TO authenticated
  USING (true);

-- Audit Logs: SELECT for authenticated users
CREATE POLICY "Authenticated users can view audit logs"
  ON public.pllm_audit_logs
  FOR SELECT
  TO authenticated
  USING (true);

-- Snapshot Ingestion: SELECT for authenticated users
CREATE POLICY "Authenticated users can view snapshot ingestion"
  ON public.pllm_snapshot_ingestion
  FOR SELECT
  TO authenticated
  USING (true);

-- Pattern Discoveries: Internal only - service role only
CREATE POLICY "Service role only for pattern discoveries"
  ON public.pllm_pattern_discoveries
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Temporal States: Internal only - service role only
CREATE POLICY "Service role only for temporal states"
  ON public.pllm_temporal_states
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Service role INSERT policies for artifacts, hypotheses, audit logs
CREATE POLICY "Service role can insert learning artifacts"
  ON public.pllm_learning_artifacts
  FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can insert hypotheses"
  ON public.pllm_hypotheses
  FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can insert audit logs"
  ON public.pllm_audit_logs
  FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can insert snapshot ingestion"
  ON public.pllm_snapshot_ingestion
  FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can update snapshot ingestion"
  ON public.pllm_snapshot_ingestion
  FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Indexes for performance
CREATE INDEX idx_pllm_artifacts_twin_id ON public.pllm_learning_artifacts(twin_id);
CREATE INDEX idx_pllm_artifacts_type ON public.pllm_learning_artifacts(artifact_type);
CREATE INDEX idx_pllm_artifacts_created ON public.pllm_learning_artifacts(created_at DESC);
CREATE INDEX idx_pllm_patterns_twin_id ON public.pllm_pattern_discoveries(twin_id);
CREATE INDEX idx_pllm_hypotheses_twin_id ON public.pllm_hypotheses(twin_id);
CREATE INDEX idx_pllm_hypotheses_artifact ON public.pllm_hypotheses(artifact_id);
CREATE INDEX idx_pllm_temporal_twin_id ON public.pllm_temporal_states(twin_id);
CREATE INDEX idx_pllm_audit_event_type ON public.pllm_audit_logs(event_type);
CREATE INDEX idx_pllm_audit_created ON public.pllm_audit_logs(created_at DESC);
CREATE INDEX idx_pllm_snapshot_twin_id ON public.pllm_snapshot_ingestion(twin_id);
CREATE INDEX idx_pllm_snapshot_hash ON public.pllm_snapshot_ingestion(snapshot_hash);

-- Trigger for updated_at on learning_artifacts
CREATE TRIGGER update_pllm_artifacts_updated_at
  BEFORE UPDATE ON public.pllm_learning_artifacts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();