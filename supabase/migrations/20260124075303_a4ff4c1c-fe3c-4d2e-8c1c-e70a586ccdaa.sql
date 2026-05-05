-- AcuVital One ↔ Twinsphere Digital Twin Integration
-- Prompt 3: Consent & Governance Engine
-- Prompt 4: Data Payload Definition
-- Prompt 9: Audit, Compliance & Traceability

-- =====================================================
-- TABLE: acuvital_twinsphere_consent
-- Purpose: Explicit consent for Twinsphere digital twin modeling
-- =====================================================
CREATE TABLE IF NOT EXISTS public.acuvital_twinsphere_consent (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Consent State
  is_enabled BOOLEAN DEFAULT false,
  consent_type TEXT DEFAULT 'explicit', -- explicit | time_bound | revoked
  consent_granted_at TIMESTAMPTZ,
  consent_expires_at TIMESTAMPTZ,
  
  -- Scope Controls
  allowed_categories TEXT[] DEFAULT '{}', -- ['vital', 'metabolic', 'derived', 'composite', 'contextual']
  excluded_parameters TEXT[] DEFAULT '{}', -- Specific parameters excluded
  allow_longitudinal_learning BOOLEAN DEFAULT false,
  allow_modeled_insights BOOLEAN DEFAULT false,
  
  -- AI Interpretation
  allow_ai_interpretation BOOLEAN DEFAULT false,
  ai_interpretation_role TEXT DEFAULT 'patient', -- patient | physician
  
  -- Revocation
  revoked_at TIMESTAMPTZ,
  revocation_reason TEXT,
  
  -- Metadata
  last_sync_at TIMESTAMPTZ,
  sync_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT unique_user_consent UNIQUE (user_id)
);

-- =====================================================
-- TABLE: acuvital_twinsphere_payloads
-- Purpose: Data payloads sent from AcuVital One to Twinsphere
-- =====================================================
CREATE TABLE IF NOT EXISTS public.acuvital_twinsphere_payloads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  consent_id UUID REFERENCES acuvital_twinsphere_consent(id),
  
  -- Payload Content
  payload_version TEXT DEFAULT '1.0.0',
  payload_type TEXT DEFAULT 'calibrated_sync', -- calibrated_sync | longitudinal_update | insight_request
  
  -- Time-series vectors (never raw signals)
  time_series_vectors JSONB DEFAULT '{}',
  
  -- Confidence bands per parameter
  confidence_bands JSONB DEFAULT '{}',
  
  -- Calibration state metadata
  calibration_state JSONB DEFAULT '{}',
  
  -- Parameter categories included
  parameter_categories TEXT[] DEFAULT '{}',
  
  -- Validation
  validation_passed BOOLEAN DEFAULT false,
  validation_errors TEXT[],
  
  -- Sync status
  sync_status TEXT DEFAULT 'pending', -- pending | sent | acknowledged | failed
  synced_at TIMESTAMPTZ,
  acknowledged_at TIMESTAMPTZ,
  
  -- Error handling
  retry_count INTEGER DEFAULT 0,
  last_error TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- TABLE: acuvital_twinsphere_insights
-- Purpose: Modeled insights returned from Twinsphere
-- =====================================================
CREATE TABLE IF NOT EXISTS public.acuvital_twinsphere_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  payload_id UUID REFERENCES acuvital_twinsphere_payloads(id),
  
  -- Insight Content
  insight_type TEXT NOT NULL, -- deviation_alert | trend_pattern | baseline_shift | modeled_trajectory
  insight_category TEXT, -- cardiovascular | metabolic | respiratory | composite
  
  -- Safety Labels (Prompt 7: Guardrails)
  is_advisory BOOLEAN DEFAULT true,
  is_non_diagnostic BOOLEAN DEFAULT true,
  is_modeled BOOLEAN DEFAULT true, -- Always true for Twinsphere outputs
  
  -- Insight Data
  insight_summary TEXT,
  insight_details JSONB DEFAULT '{}',
  
  -- Calibration & Confidence (Prompt 5: Parameter Coverage)
  calibration_depth NUMERIC, -- 0.0 to 1.0
  confidence_score NUMERIC, -- 0.0 to 1.0
  data_sufficiency TEXT, -- insufficient | partial | sufficient
  
  -- Parameters involved
  input_parameters TEXT[] DEFAULT '{}',
  input_confidence_map JSONB DEFAULT '{}',
  
  -- Visibility Controls
  patient_visible BOOLEAN DEFAULT true,
  physician_visible BOOLEAN DEFAULT true,
  
  -- Guardrail Flags
  triggered_alert BOOLEAN DEFAULT false, -- Must always be false
  suggested_treatment BOOLEAN DEFAULT false, -- Must always be false
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- TABLE: acuvital_twinsphere_audit
-- Purpose: Full audit logging for HIPAA/PDPA compliance (Prompt 9)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.acuvital_twinsphere_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Event Type
  event_type TEXT NOT NULL, -- consent_granted | consent_revoked | data_sent | twin_updated | insight_generated | insight_consumed | sync_failed
  event_category TEXT, -- consent | sync | insight | error
  
  -- Event Details
  event_details JSONB DEFAULT '{}',
  
  -- Resource References
  consent_id UUID,
  payload_id UUID,
  insight_id UUID,
  
  -- Actor Information (hashed for privacy)
  actor_id_hash TEXT, -- SHA256 of user_id
  actor_role TEXT,
  
  -- Metadata (hashed for privacy)
  ip_hash TEXT,
  user_agent_hash TEXT,
  
  -- Visibility Controls (Prompt 9)
  patient_visible BOOLEAN DEFAULT true, -- Summarized entries for patients
  compliance_visible BOOLEAN DEFAULT true, -- Metadata-only for compliance
  admin_phi_visible BOOLEAN DEFAULT false, -- Never expose PHI to admins
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- TABLE: acuvital_twinsphere_org_config
-- Purpose: Organization-level Twinsphere settings
-- =====================================================
CREATE TABLE IF NOT EXISTS public.acuvital_twinsphere_org_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  
  -- Feature Enablement
  twinsphere_enabled BOOLEAN DEFAULT false,
  
  -- Org Admin Controls (cannot view twin data)
  admin_can_view_twin_data BOOLEAN DEFAULT false, -- Always false, enforced by CHECK
  admin_can_override_consent BOOLEAN DEFAULT false, -- Always false, enforced by CHECK
  
  -- Sync Settings
  default_sync_interval_minutes INTEGER DEFAULT 60,
  max_payload_age_hours INTEGER DEFAULT 24,
  
  -- Compliance
  require_explicit_consent BOOLEAN DEFAULT true,
  audit_retention_days INTEGER DEFAULT 2555, -- 7 years for HIPAA
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Enforcement: Org Admin can never view twin data (Prompt 10)
  CONSTRAINT org_admin_no_twin_data CHECK (admin_can_view_twin_data = false),
  CONSTRAINT org_admin_no_consent_override CHECK (admin_can_override_consent = false),
  
  CONSTRAINT unique_org_config UNIQUE (organization_id)
);

-- =====================================================
-- TABLE: acuvital_calibration_thresholds
-- Purpose: Confidence thresholds for Twinsphere sync (Prompt 5)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.acuvital_calibration_thresholds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  parameter_type TEXT NOT NULL,
  parameter_category TEXT NOT NULL,
  
  -- Thresholds
  min_confidence_for_sync NUMERIC DEFAULT 0.6,
  min_calibration_depth NUMERIC DEFAULT 0.3,
  
  -- Exclusion Rules
  exclude_if_uncalibrated BOOLEAN DEFAULT true,
  exclude_if_low_confidence BOOLEAN DEFAULT true,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT unique_param_threshold UNIQUE (parameter_type)
);

-- =====================================================
-- INDEXES for performance
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_twinsphere_consent_user ON acuvital_twinsphere_consent(user_id);
CREATE INDEX IF NOT EXISTS idx_twinsphere_payloads_user ON acuvital_twinsphere_payloads(user_id);
CREATE INDEX IF NOT EXISTS idx_twinsphere_payloads_status ON acuvital_twinsphere_payloads(sync_status);
CREATE INDEX IF NOT EXISTS idx_twinsphere_insights_user ON acuvital_twinsphere_insights(user_id);
CREATE INDEX IF NOT EXISTS idx_twinsphere_insights_type ON acuvital_twinsphere_insights(insight_type);
CREATE INDEX IF NOT EXISTS idx_twinsphere_audit_user ON acuvital_twinsphere_audit(user_id);
CREATE INDEX IF NOT EXISTS idx_twinsphere_audit_event ON acuvital_twinsphere_audit(event_type);
CREATE INDEX IF NOT EXISTS idx_twinsphere_audit_created ON acuvital_twinsphere_audit(created_at);

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================
ALTER TABLE acuvital_twinsphere_consent ENABLE ROW LEVEL SECURITY;
ALTER TABLE acuvital_twinsphere_payloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE acuvital_twinsphere_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE acuvital_twinsphere_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE acuvital_twinsphere_org_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE acuvital_calibration_thresholds ENABLE ROW LEVEL SECURITY;

-- Users can only access their own consent
CREATE POLICY "Users can view own Twinsphere consent" ON acuvital_twinsphere_consent
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own Twinsphere consent" ON acuvital_twinsphere_consent
  FOR ALL USING (auth.uid() = user_id);

-- Users can view their own payloads
CREATE POLICY "Users can view own Twinsphere payloads" ON acuvital_twinsphere_payloads
  FOR SELECT USING (auth.uid() = user_id);

-- Users can view their own insights
CREATE POLICY "Users can view own Twinsphere insights" ON acuvital_twinsphere_insights
  FOR SELECT USING (auth.uid() = user_id);

-- Users can view their own audit logs
CREATE POLICY "Users can view own Twinsphere audit" ON acuvital_twinsphere_audit
  FOR SELECT USING (auth.uid() = user_id AND patient_visible = true);

-- Thresholds are readable by all authenticated users
CREATE POLICY "Authenticated users can view thresholds" ON acuvital_calibration_thresholds
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- =====================================================
-- Insert default thresholds (Prompt 5: Parameter Coverage)
-- =====================================================
INSERT INTO acuvital_calibration_thresholds (parameter_type, parameter_category, min_confidence_for_sync, min_calibration_depth)
VALUES 
  -- Physiological
  ('heart_rate', 'vital', 0.7, 0.5),
  ('blood_pressure_systolic', 'vital', 0.7, 0.5),
  ('blood_pressure_diastolic', 'vital', 0.7, 0.5),
  ('spo2', 'vital', 0.75, 0.5),
  ('respiratory_rate', 'vital', 0.65, 0.4),
  ('temperature', 'vital', 0.6, 0.3),
  
  -- Derived (HRV)
  ('hrv_sdnn', 'derived', 0.6, 0.4),
  ('hrv_rmssd', 'derived', 0.6, 0.4),
  ('hrv_lf_hf_ratio', 'derived', 0.55, 0.35),
  
  -- Composite
  ('stress_index', 'composite', 0.5, 0.3),
  ('recovery_score', 'composite', 0.5, 0.3),
  ('fatigue_indicator', 'composite', 0.5, 0.3),
  ('cardiovascular_strain', 'composite', 0.55, 0.4),
  ('autonomic_balance', 'composite', 0.5, 0.3),
  
  -- Contextual
  ('activity_baseline_hr', 'contextual', 0.4, 0.2),
  ('circadian_factor', 'contextual', 0.4, 0.2)
ON CONFLICT (parameter_type) DO NOTHING;