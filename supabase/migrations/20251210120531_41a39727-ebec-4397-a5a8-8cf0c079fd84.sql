-- =============================================
-- FORECURA MONITORING MODULE - DATABASE SCHEMA
-- =============================================

-- 1. Device Registry
CREATE TABLE public.monitoring_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  udi TEXT UNIQUE,
  manufacturer TEXT NOT NULL,
  model TEXT NOT NULL,
  serial_number TEXT,
  firmware_version TEXT,
  device_type TEXT NOT NULL,
  connectivity JSONB DEFAULT '[]',
  location JSONB,
  calibration_date DATE,
  last_seen TIMESTAMPTZ,
  status TEXT DEFAULT 'offline',
  certificate_expiry DATE,
  organization_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Device Observations (FHIR-compatible)
CREATE TABLE public.monitoring_device_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID,
  device_id UUID REFERENCES public.monitoring_devices(id),
  observation_type TEXT NOT NULL,
  observation_code TEXT,
  value NUMERIC NOT NULL,
  unit TEXT NOT NULL,
  device_timestamp TIMESTAMPTZ NOT NULL,
  ingestion_timestamp TIMESTAMPTZ DEFAULT NOW(),
  device_confidence NUMERIC,
  quality_flags JSONB DEFAULT '{}',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Validation Records (screening ↔ device comparison)
CREATE TABLE public.monitoring_validation_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  screening_id UUID NOT NULL,
  screening_type TEXT NOT NULL,
  screening_value NUMERIC NOT NULL,
  screening_confidence NUMERIC,
  observation_id UUID REFERENCES public.monitoring_device_observations(id),
  device_value NUMERIC NOT NULL,
  device_confidence NUMERIC,
  difference NUMERIC GENERATED ALWAYS AS (device_value - screening_value) STORED,
  abs_difference NUMERIC GENERATED ALWAYS AS (ABS(device_value - screening_value)) STORED,
  within_threshold BOOLEAN,
  threshold_value NUMERIC,
  pairing_window_seconds INTEGER DEFAULT 15,
  biomarker_name TEXT NOT NULL,
  analysis JSONB DEFAULT '{}',
  patient_id UUID,
  validated_by UUID,
  validated_at TIMESTAMPTZ,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Clinician Events (confirmations/overrides)
CREATE TABLE public.monitoring_clinician_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  validation_record_id UUID REFERENCES public.monitoring_validation_records(id),
  event_type TEXT NOT NULL,
  actor_id UUID NOT NULL,
  actor_role TEXT,
  notes TEXT,
  override_value NUMERIC,
  quality_issue_type TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'
);

-- 5. AI Services Validation Summary
CREATE TABLE public.monitoring_ai_service_validations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ai_service TEXT NOT NULL,
  parameter_name TEXT NOT NULL,
  total_validations INTEGER DEFAULT 0,
  confirmed_count INTEGER DEFAULT 0,
  rejected_count INTEGER DEFAULT 0,
  flagged_count INTEGER DEFAULT 0,
  mean_bias NUMERIC,
  std_deviation NUMERIC,
  mean_absolute_error NUMERIC,
  correlation_coefficient NUMERIC,
  bland_altman_upper NUMERIC,
  bland_altman_lower NUMERIC,
  within_threshold_percentage NUMERIC,
  last_validation_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(ai_service, parameter_name)
);

-- 6. Validation Thresholds (configurable)
CREATE TABLE public.monitoring_validation_thresholds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  biomarker_name TEXT NOT NULL,
  threshold_value NUMERIC NOT NULL,
  threshold_unit TEXT,
  threshold_type TEXT DEFAULT 'absolute',
  device_type TEXT,
  organization_id UUID,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Audit Trail
CREATE TABLE public.monitoring_audit_trail (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  actor_id UUID,
  changes JSONB DEFAULT '{}',
  device_firmware TEXT,
  device_serial TEXT,
  waveform_reference TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Monitoring Alerts
CREATE TABLE public.monitoring_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type TEXT NOT NULL,
  severity TEXT NOT NULL,
  device_id UUID REFERENCES public.monitoring_devices(id),
  biomarker_name TEXT,
  message TEXT NOT NULL,
  acknowledged_by UUID,
  acknowledged_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE public.monitoring_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitoring_device_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitoring_validation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitoring_clinician_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitoring_ai_service_validations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitoring_validation_thresholds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitoring_audit_trail ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitoring_alerts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for super_user access
CREATE POLICY "Super users can manage monitoring_devices"
  ON public.monitoring_devices FOR ALL
  USING (public.is_super_user_secure(auth.uid()))
  WITH CHECK (public.is_super_user_secure(auth.uid()));

CREATE POLICY "Super users can manage monitoring_device_observations"
  ON public.monitoring_device_observations FOR ALL
  USING (public.is_super_user_secure(auth.uid()))
  WITH CHECK (public.is_super_user_secure(auth.uid()));

CREATE POLICY "Super users can manage monitoring_validation_records"
  ON public.monitoring_validation_records FOR ALL
  USING (public.is_super_user_secure(auth.uid()))
  WITH CHECK (public.is_super_user_secure(auth.uid()));

CREATE POLICY "Super users can manage monitoring_clinician_events"
  ON public.monitoring_clinician_events FOR ALL
  USING (public.is_super_user_secure(auth.uid()))
  WITH CHECK (public.is_super_user_secure(auth.uid()));

CREATE POLICY "Super users can manage monitoring_ai_service_validations"
  ON public.monitoring_ai_service_validations FOR ALL
  USING (public.is_super_user_secure(auth.uid()))
  WITH CHECK (public.is_super_user_secure(auth.uid()));

CREATE POLICY "Super users can manage monitoring_validation_thresholds"
  ON public.monitoring_validation_thresholds FOR ALL
  USING (public.is_super_user_secure(auth.uid()))
  WITH CHECK (public.is_super_user_secure(auth.uid()));

CREATE POLICY "Super users can manage monitoring_audit_trail"
  ON public.monitoring_audit_trail FOR ALL
  USING (public.is_super_user_secure(auth.uid()))
  WITH CHECK (public.is_super_user_secure(auth.uid()));

CREATE POLICY "Super users can manage monitoring_alerts"
  ON public.monitoring_alerts FOR ALL
  USING (public.is_super_user_secure(auth.uid()))
  WITH CHECK (public.is_super_user_secure(auth.uid()));

-- Indexes for performance
CREATE INDEX idx_monitoring_observations_patient ON public.monitoring_device_observations(patient_id);
CREATE INDEX idx_monitoring_observations_device ON public.monitoring_device_observations(device_id);
CREATE INDEX idx_monitoring_observations_timestamp ON public.monitoring_device_observations(device_timestamp);
CREATE INDEX idx_monitoring_validations_patient ON public.monitoring_validation_records(patient_id);
CREATE INDEX idx_monitoring_validations_status ON public.monitoring_validation_records(status);
CREATE INDEX idx_monitoring_validations_biomarker ON public.monitoring_validation_records(biomarker_name);
CREATE INDEX idx_monitoring_ai_validations_service ON public.monitoring_ai_service_validations(ai_service);
CREATE INDEX idx_monitoring_alerts_severity ON public.monitoring_alerts(severity);

-- Trigger for updated_at on devices
CREATE OR REPLACE FUNCTION public.update_monitoring_devices_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public';

CREATE TRIGGER update_monitoring_devices_timestamp
  BEFORE UPDATE ON public.monitoring_devices
  FOR EACH ROW EXECUTE FUNCTION public.update_monitoring_devices_updated_at();

-- Insert default validation thresholds
INSERT INTO public.monitoring_validation_thresholds (biomarker_name, threshold_value, threshold_unit, threshold_type) VALUES
  ('hemoglobin', 0.5, 'g/dL', 'absolute'),
  ('spo2', 2, '%', 'absolute'),
  ('glucose', 15, 'mg/dL', 'absolute'),
  ('heart_rate', 5, 'bpm', 'absolute'),
  ('blood_pressure_systolic', 5, 'mmHg', 'absolute'),
  ('blood_pressure_diastolic', 5, 'mmHg', 'absolute'),
  ('respiratory_rate', 2, '/min', 'absolute'),
  ('hrv', 10, 'ms', 'absolute'),
  ('temperature', 0.3, '°C', 'absolute');