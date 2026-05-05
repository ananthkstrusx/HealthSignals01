-- ============================================================
-- VitalFusion AI v2.0 - FULL SYSTEM RESET
-- Master Spec Compliant: Drop ALL legacy tables
-- ============================================================

-- Drop VitalFusion core tables
DROP TABLE IF EXISTS vitalfusion_results CASCADE;
DROP TABLE IF EXISTS vitalfusion_pipeline_audit CASCADE;
DROP TABLE IF EXISTS vitalfusion_ml_calibrations CASCADE;
DROP TABLE IF EXISTS vitalfusion_layered_corrections CASCADE;
DROP TABLE IF EXISTS vitalfusion_dev_results CASCADE;
DROP TABLE IF EXISTS vitalfusion_dev_profiles CASCADE;
DROP TABLE IF EXISTS vitalfusion_dev_calibrations CASCADE;
DROP TABLE IF EXISTS vitalfusion_user_profiles CASCADE;
DROP TABLE IF EXISTS vitalfusion_scan_lockouts CASCADE;
DROP TABLE IF EXISTS vitalfusion_caregiver_authorizations CASCADE;

-- Drop VFSE tables
DROP TABLE IF EXISTS vfse_stabilized_outputs CASCADE;
DROP TABLE IF EXISTS vfse_temporal_states CASCADE;
DROP TABLE IF EXISTS vfse_calibration_anchors CASCADE;

-- Drop VBSE tables
DROP TABLE IF EXISTS vbse_user_vital_baselines CASCADE;
DROP TABLE IF EXISTS vbse_vital_readings CASCADE;
DROP TABLE IF EXISTS vbse_calibration_history CASCADE;

-- Drop ABSE tables (already have types)
DROP TABLE IF EXISTS abse_coherence_rules CASCADE;
DROP TABLE IF EXISTS abse_debug_logs CASCADE;
DROP TABLE IF EXISTS abse_device_calibration_profiles CASCADE;
DROP TABLE IF EXISTS abse_environment_scores CASCADE;
DROP TABLE IF EXISTS abse_personal_baselines CASCADE;
DROP TABLE IF EXISTS abse_stabilized_readings CASCADE;
DROP TABLE IF EXISTS abse_temporal_filters CASCADE;

-- Drop HRV analysis tables
DROP TABLE IF EXISTS hrv_analysis_results CASCADE;

-- Drop calibration tables
DROP TABLE IF EXISTS calibration_logs CASCADE;
DROP TABLE IF EXISTS device_calibration_data CASCADE;
DROP TABLE IF EXISTS ml_calibration_samples CASCADE;
DROP TABLE IF EXISTS calibration_feedback_samples CASCADE;

-- Drop any remaining legacy tables
DROP TABLE IF EXISTS spectra_sense_results CASCADE;
DROP TABLE IF EXISTS facial_biomarker_results CASCADE;
DROP TABLE IF EXISTS signal_quality_logs CASCADE;
DROP TABLE IF EXISTS rppg_signal_cache CASCADE;

-- ============================================================
-- Create NEW v2.0 Schema (Clean Slate)
-- ============================================================

-- Core scans table with minimal, clean structure
CREATE TABLE vitalfusion_v2_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  scan_timestamp TIMESTAMPTZ DEFAULT NOW(),
  scan_mode TEXT CHECK (scan_mode IN ('face', 'finger', 'dual')) DEFAULT 'face',
  
  -- Signal quality (computed AFTER temporal smoothing)
  signal_quality_score NUMERIC CHECK (signal_quality_score >= 0 AND signal_quality_score <= 100),
  convergence_status TEXT CHECK (convergence_status IN ('converged', 'converging', 'unstable')),
  
  -- Processing metadata
  processing_duration_ms INTEGER,
  frames_captured INTEGER,
  fps_achieved NUMERIC,
  
  -- Quality gates passed
  roi_stability_passed BOOLEAN DEFAULT false,
  temporal_smoothing_passed BOOLEAN DEFAULT false,
  sqi_threshold_passed BOOLEAN DEFAULT false,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Confidence-gated outputs (trends only for medium confidence)
CREATE TABLE vitalfusion_v2_outputs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id UUID REFERENCES vitalfusion_v2_scans(id) ON DELETE CASCADE,
  
  -- Metric identification
  metric_type TEXT NOT NULL,
  metric_category TEXT CHECK (metric_category IN ('vital', 'metabolic', 'renal', 'electrolyte', 'neuro', 'respiratory', 'composite')),
  
  -- Value and confidence
  value NUMERIC,
  trend_direction TEXT CHECK (trend_direction IN ('increasing', 'stable', 'decreasing')),
  confidence_score NUMERIC CHECK (confidence_score >= 0 AND confidence_score <= 1),
  
  -- Display eligibility (Master Spec UI Gating)
  display_eligibility TEXT CHECK (display_eligibility IN ('hide', 'trend_only', 'numeric')) NOT NULL,
  
  -- Safety checks
  bias_checked BOOLEAN DEFAULT true,
  pathological_check_passed BOOLEAN DEFAULT true,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Calibration anchors (clinical, device, finger, passive)
CREATE TABLE vitalfusion_v2_calibration (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Source type
  source TEXT CHECK (source IN ('clinical', 'device', 'finger_ppg', 'passive')) NOT NULL,
  
  -- Anchor data (never overrides proprietary math, only lifts confidence)
  anchor_data JSONB NOT NULL,
  
  -- Decay management
  created_at TIMESTAMPTZ DEFAULT NOW(),
  decay_timestamp TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true
);

-- Bias drift monitoring
CREATE TABLE vitalfusion_v2_bias_monitoring (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_type TEXT NOT NULL,
  
  -- Cohort tracking (internal only, never exposed)
  cohort_type TEXT CHECK (cohort_type IN ('age_band', 'skin_tone_band', 'sex')),
  cohort_value TEXT,
  
  -- Residual tracking
  residual_mean NUMERIC,
  residual_std NUMERIC,
  sample_count INTEGER,
  
  -- Drift detection
  drift_detected BOOLEAN DEFAULT false,
  suppression_triggered BOOLEAN DEFAULT false,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Composite indices (proprietary formulas never exposed)
CREATE TABLE vitalfusion_v2_composite_indices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id UUID REFERENCES vitalfusion_v2_scans(id) ON DELETE CASCADE,
  
  -- Index type
  index_type TEXT CHECK (index_type IN ('vital_stability', 'metabolic_balance', 'neuro_respiratory_risk')) NOT NULL,
  
  -- Value (formula never exposed)
  value NUMERIC,
  confidence_score NUMERIC CHECK (confidence_score >= 0 AND confidence_score <= 1),
  display_eligibility TEXT CHECK (display_eligibility IN ('hide', 'trend_only', 'numeric')) NOT NULL,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE vitalfusion_v2_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE vitalfusion_v2_outputs ENABLE ROW LEVEL SECURITY;
ALTER TABLE vitalfusion_v2_calibration ENABLE ROW LEVEL SECURITY;
ALTER TABLE vitalfusion_v2_bias_monitoring ENABLE ROW LEVEL SECURITY;
ALTER TABLE vitalfusion_v2_composite_indices ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Users can only access their own data
CREATE POLICY "Users can view their own scans" ON vitalfusion_v2_scans
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own scans" ON vitalfusion_v2_scans
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own outputs" ON vitalfusion_v2_outputs
  FOR SELECT USING (
    scan_id IN (SELECT id FROM vitalfusion_v2_scans WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can insert their own outputs" ON vitalfusion_v2_outputs
  FOR INSERT WITH CHECK (
    scan_id IN (SELECT id FROM vitalfusion_v2_scans WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can view their own calibration" ON vitalfusion_v2_calibration
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own calibration" ON vitalfusion_v2_calibration
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own calibration" ON vitalfusion_v2_calibration
  FOR UPDATE USING (auth.uid() = user_id);

-- Bias monitoring is internal only (no user access)
CREATE POLICY "No direct user access to bias monitoring" ON vitalfusion_v2_bias_monitoring
  FOR ALL USING (false);

CREATE POLICY "Users can view their own composite indices" ON vitalfusion_v2_composite_indices
  FOR SELECT USING (
    scan_id IN (SELECT id FROM vitalfusion_v2_scans WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can insert their own composite indices" ON vitalfusion_v2_composite_indices
  FOR INSERT WITH CHECK (
    scan_id IN (SELECT id FROM vitalfusion_v2_scans WHERE user_id = auth.uid())
  );

-- Create indexes for performance
CREATE INDEX idx_v2_scans_user_id ON vitalfusion_v2_scans(user_id);
CREATE INDEX idx_v2_scans_timestamp ON vitalfusion_v2_scans(scan_timestamp DESC);
CREATE INDEX idx_v2_outputs_scan_id ON vitalfusion_v2_outputs(scan_id);
CREATE INDEX idx_v2_outputs_metric_type ON vitalfusion_v2_outputs(metric_type);
CREATE INDEX idx_v2_calibration_user_id ON vitalfusion_v2_calibration(user_id);
CREATE INDEX idx_v2_calibration_active ON vitalfusion_v2_calibration(is_active) WHERE is_active = true;
CREATE INDEX idx_v2_composites_scan_id ON vitalfusion_v2_composite_indices(scan_id);