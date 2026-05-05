-- Phase 3-7: VitalFusion AI Integration Tables

-- Digital Twin Snapshots
CREATE TABLE IF NOT EXISTS public.monitoring_digital_twin_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  admission_id UUID REFERENCES monitoring_patient_admissions(id) ON DELETE SET NULL,
  physiology_state_vector JSONB NOT NULL DEFAULT '{}',
  baseline_deviations JSONB DEFAULT '{}',
  risk_predictions JSONB DEFAULT '{}',
  vitalfusion_screening_id UUID,
  device_observation_ids UUID[] DEFAULT '{}',
  snapshot_timestamp TIMESTAMPTZ DEFAULT NOW(),
  model_version TEXT DEFAULT '1.0.0',
  confidence_score DECIMAL(5,4) CHECK (confidence_score >= 0 AND confidence_score <= 1),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Stability Index History
CREATE TABLE IF NOT EXISTS public.monitoring_stability_index (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  admission_id UUID REFERENCES monitoring_patient_admissions(id) ON DELETE SET NULL,
  stability_score DECIMAL(5,2) CHECK (stability_score >= 0 AND stability_score <= 100),
  vitals_stability_score DECIMAL(5,2),
  biomarker_trend_score DECIMAL(5,2),
  validation_concordance_score DECIMAL(5,2),
  device_reliability_score DECIMAL(5,2),
  baseline_deviation_penalty DECIMAL(5,2),
  contributing_factors JSONB DEFAULT '{}',
  trend_direction TEXT CHECK (trend_direction IN ('improving', 'stable', 'declining', 'unknown')),
  risk_level TEXT CHECK (risk_level IN ('low', 'moderate', 'high', 'critical')),
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insight Moments
CREATE TABLE IF NOT EXISTS public.monitoring_insight_moments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  admission_id UUID REFERENCES monitoring_patient_admissions(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  insight_type TEXT CHECK (insight_type IN ('trend', 'anomaly', 'prediction', 'recommendation', 'correlation')),
  supporting_signals JSONB DEFAULT '[]',
  severity TEXT CHECK (severity IN ('info', 'warning', 'critical')) DEFAULT 'info',
  recommended_action TEXT,
  acknowledged BOOLEAN DEFAULT FALSE,
  acknowledged_by UUID REFERENCES profiles(id),
  acknowledged_at TIMESTAMPTZ,
  dismissed BOOLEAN DEFAULT FALSE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- VitalFusion Fusion Results
CREATE TABLE IF NOT EXISTS public.monitoring_fusion_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  admission_id UUID REFERENCES monitoring_patient_admissions(id) ON DELETE SET NULL,
  device_observation_ids UUID[] DEFAULT '{}',
  vitalfusion_result_id UUID,
  fused_state JSONB NOT NULL DEFAULT '{}',
  concordance_scores JSONB DEFAULT '{}',
  drift_indicators JSONB DEFAULT '{}',
  fusion_confidence DECIMAL(5,4),
  fusion_method TEXT DEFAULT 'weighted_average',
  processing_time_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Device Health Scores
CREATE TABLE IF NOT EXISTS public.monitoring_device_health (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id UUID NOT NULL REFERENCES monitoring_devices(id) ON DELETE CASCADE,
  health_score DECIMAL(5,2) CHECK (health_score >= 0 AND health_score <= 100),
  reliability_score DECIMAL(5,2),
  calibration_status TEXT CHECK (calibration_status IN ('calibrated', 'needs_calibration', 'expired', 'unknown')),
  last_calibration_date TIMESTAMPTZ,
  drift_coefficient DECIMAL(8,6),
  bias_offset JSONB DEFAULT '{}',
  error_rate DECIMAL(5,4),
  uptime_percent DECIMAL(5,2),
  last_heartbeat TIMESTAMPTZ,
  issues JSONB DEFAULT '[]',
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Alert Escalations
CREATE TABLE IF NOT EXISTS public.monitoring_alert_escalations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID NOT NULL REFERENCES monitoring_alerts(id) ON DELETE CASCADE,
  escalation_level INTEGER DEFAULT 1,
  escalated_to UUID REFERENCES profiles(id),
  escalation_reason TEXT,
  notification_sent BOOLEAN DEFAULT FALSE,
  notification_method TEXT CHECK (notification_method IN ('in_app', 'sms', 'email', 'push', 'call')),
  response_deadline TIMESTAMPTZ,
  responded_at TIMESTAMPTZ,
  response_action TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.monitoring_digital_twin_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitoring_stability_index ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitoring_insight_moments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitoring_fusion_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitoring_device_health ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitoring_alert_escalations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for Digital Twin Snapshots
CREATE POLICY "Users can view own digital twin snapshots" ON public.monitoring_digital_twin_snapshots
  FOR SELECT USING (patient_id = auth.uid() OR public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

CREATE POLICY "Medical staff can insert digital twin snapshots" ON public.monitoring_digital_twin_snapshots
  FOR INSERT WITH CHECK (public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

-- RLS Policies for Stability Index
CREATE POLICY "Users can view own stability index" ON public.monitoring_stability_index
  FOR SELECT USING (patient_id = auth.uid() OR public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

CREATE POLICY "Medical staff can insert stability index" ON public.monitoring_stability_index
  FOR INSERT WITH CHECK (public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

-- RLS Policies for Insight Moments
CREATE POLICY "Users can view own insights" ON public.monitoring_insight_moments
  FOR SELECT USING (patient_id = auth.uid() OR public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

CREATE POLICY "Medical staff can manage insights" ON public.monitoring_insight_moments
  FOR ALL USING (public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

-- RLS Policies for Fusion Results
CREATE POLICY "Users can view own fusion results" ON public.monitoring_fusion_results
  FOR SELECT USING (patient_id = auth.uid() OR public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

CREATE POLICY "Medical staff can insert fusion results" ON public.monitoring_fusion_results
  FOR INSERT WITH CHECK (public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

-- RLS Policies for Device Health
CREATE POLICY "Medical staff can view device health" ON public.monitoring_device_health
  FOR SELECT USING (public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

CREATE POLICY "Medical staff can manage device health" ON public.monitoring_device_health
  FOR ALL USING (public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

-- RLS Policies for Alert Escalations
CREATE POLICY "Medical staff can view escalations" ON public.monitoring_alert_escalations
  FOR SELECT USING (public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

CREATE POLICY "Medical staff can manage escalations" ON public.monitoring_alert_escalations
  FOR ALL USING (public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

-- Enable Realtime for key tables
ALTER TABLE monitoring_stability_index REPLICA IDENTITY FULL;
ALTER TABLE monitoring_insight_moments REPLICA IDENTITY FULL;
ALTER TABLE monitoring_alerts REPLICA IDENTITY FULL;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_digital_twin_patient ON monitoring_digital_twin_snapshots(patient_id, snapshot_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_stability_patient ON monitoring_stability_index(patient_id, calculated_at DESC);
CREATE INDEX IF NOT EXISTS idx_insights_patient ON monitoring_insight_moments(patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fusion_patient ON monitoring_fusion_results(patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_device_health ON monitoring_device_health(device_id, calculated_at DESC);
CREATE INDEX IF NOT EXISTS idx_escalations_alert ON monitoring_alert_escalations(alert_id, escalation_level);

-- Updated at triggers
CREATE TRIGGER update_digital_twin_updated_at BEFORE UPDATE ON monitoring_digital_twin_snapshots
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();