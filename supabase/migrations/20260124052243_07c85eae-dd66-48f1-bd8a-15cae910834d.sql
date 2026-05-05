-- ============================================
-- AcuVital One - Complete Database Schema
-- Clean-slate, isolated from VitalFusion
-- ============================================

-- Table 1: Primary scan records
CREATE TABLE public.acuvital_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  scan_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  scan_mode TEXT DEFAULT 'face',
  scan_duration_seconds INTEGER DEFAULT 60,
  signal_quality_score NUMERIC(5,3),
  convergence_status TEXT DEFAULT 'pending',
  roi_stability_passed BOOLEAN DEFAULT FALSE,
  temporal_smoothing_passed BOOLEAN DEFAULT FALSE,
  sqi_threshold_passed BOOLEAN DEFAULT FALSE,
  frames_captured INTEGER,
  fps_achieved NUMERIC(5,2),
  processing_duration_ms INTEGER,
  context_profile JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table 2: All metric outputs with confidence gating
CREATE TABLE public.acuvital_outputs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id UUID REFERENCES public.acuvital_scans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  domain TEXT NOT NULL,
  metric_type TEXT NOT NULL,
  value NUMERIC(12,4),
  confidence_score NUMERIC(3,2),
  display_eligibility TEXT NOT NULL DEFAULT 'hidden',
  trend_direction TEXT,
  suppression_reason TEXT,
  is_suppressed BOOLEAN DEFAULT FALSE,
  bias_checked BOOLEAN DEFAULT TRUE,
  pathological_check_passed BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table 3: User calibration data
CREATE TABLE public.acuvital_calibrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  calibration_type TEXT NOT NULL,
  source TEXT,
  metric_type TEXT NOT NULL,
  reference_value NUMERIC(12,4),
  decay_factor NUMERIC(5,4) DEFAULT 1.0,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table 4: Fairness drift tracking by cohort
CREATE TABLE public.acuvital_bias_monitoring (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id UUID REFERENCES public.acuvital_scans(id) ON DELETE CASCADE,
  cohort_type TEXT,
  cohort_value TEXT,
  metric_type TEXT NOT NULL,
  residual_value NUMERIC(12,6),
  drift_detected BOOLEAN DEFAULT FALSE,
  suppression_triggered BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table 5: Longitudinal trend data
CREATE TABLE public.acuvital_trend_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  metric_type TEXT NOT NULL,
  rolling_mean NUMERIC(12,4),
  rolling_std NUMERIC(12,4),
  trend_direction TEXT,
  data_points_count INTEGER DEFAULT 0,
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Indexes for performance
-- ============================================
CREATE INDEX idx_acuvital_scans_user_id ON public.acuvital_scans(user_id);
CREATE INDEX idx_acuvital_scans_timestamp ON public.acuvital_scans(scan_timestamp DESC);
CREATE INDEX idx_acuvital_outputs_scan_id ON public.acuvital_outputs(scan_id);
CREATE INDEX idx_acuvital_outputs_user_domain ON public.acuvital_outputs(user_id, domain);
CREATE INDEX idx_acuvital_calibrations_user_metric ON public.acuvital_calibrations(user_id, metric_type);
CREATE INDEX idx_acuvital_trend_user_metric ON public.acuvital_trend_history(user_id, metric_type);

-- ============================================
-- Enable Row Level Security
-- ============================================
ALTER TABLE public.acuvital_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acuvital_outputs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acuvital_calibrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acuvital_bias_monitoring ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acuvital_trend_history ENABLE ROW LEVEL SECURITY;

-- ============================================
-- RLS Policies - Users can only access their own data
-- ============================================

-- acuvital_scans policies
CREATE POLICY "Users can view own scans" ON public.acuvital_scans
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own scans" ON public.acuvital_scans
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own scans" ON public.acuvital_scans
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own scans" ON public.acuvital_scans
  FOR DELETE USING (auth.uid() = user_id);

-- acuvital_outputs policies
CREATE POLICY "Users can view own outputs" ON public.acuvital_outputs
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own outputs" ON public.acuvital_outputs
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own outputs" ON public.acuvital_outputs
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own outputs" ON public.acuvital_outputs
  FOR DELETE USING (auth.uid() = user_id);

-- acuvital_calibrations policies
CREATE POLICY "Users can view own calibrations" ON public.acuvital_calibrations
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own calibrations" ON public.acuvital_calibrations
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own calibrations" ON public.acuvital_calibrations
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own calibrations" ON public.acuvital_calibrations
  FOR DELETE USING (auth.uid() = user_id);

-- acuvital_bias_monitoring policies (read via scan relationship)
CREATE POLICY "Users can view own bias data" ON public.acuvital_bias_monitoring
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.acuvital_scans 
      WHERE id = acuvital_bias_monitoring.scan_id 
      AND user_id = auth.uid()
    )
  );
CREATE POLICY "Users can insert bias data for own scans" ON public.acuvital_bias_monitoring
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.acuvital_scans 
      WHERE id = scan_id 
      AND user_id = auth.uid()
    )
  );

-- acuvital_trend_history policies
CREATE POLICY "Users can view own trends" ON public.acuvital_trend_history
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own trends" ON public.acuvital_trend_history
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own trends" ON public.acuvital_trend_history
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own trends" ON public.acuvital_trend_history
  FOR DELETE USING (auth.uid() = user_id);