-- Create AI Biomarkers Validation Module (AIBVM) tables

-- Participant Onboarding table
CREATE TABLE aibvm_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  study_id text UNIQUE NOT NULL,
  name text NOT NULL,
  date_of_birth date NOT NULL,
  gender text NOT NULL CHECK (gender IN ('male', 'female', 'non-binary')),
  weight numeric,
  height numeric,
  bmi numeric,
  ethnicity text,
  medical_history jsonb DEFAULT '{}',
  medications jsonb DEFAULT '[]',
  qr_barcode text,
  created_at timestamp with time zone DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_at timestamp with time zone DEFAULT now()
);

-- Measurements table
CREATE TABLE aibvm_measurements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  study_id text NOT NULL REFERENCES aibvm_participants(study_id),
  biomarker_type text NOT NULL,
  ai_predicted_value numeric,
  measurement_timestamp timestamp with time zone DEFAULT now(),
  quality_flag text DEFAULT 'good' CHECK (quality_flag IN ('good', 'fair', 'poor', 'failed')),
  measurement_attempts integer DEFAULT 1,
  device_id text,
  ai_model_version text,
  sensor_data jsonb DEFAULT '{}',
  environmental_data jsonb DEFAULT '{}',
  qc_checks jsonb DEFAULT '{}',
  retry_reasons text[],
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Lab linkage table
CREATE TABLE aibvm_lab_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  study_id text NOT NULL REFERENCES aibvm_participants(study_id),
  lab_sample_id text,
  lab_timestamp timestamp with time zone,
  biomarker_type text NOT NULL,
  lab_reference_value numeric,
  lab_method text,
  lab_facility text,
  lab_technician text,
  quality_control_passed boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Data logging & audit table  
CREATE TABLE aibvm_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  study_id text NOT NULL REFERENCES aibvm_participants(study_id),
  measurement_id uuid REFERENCES aibvm_measurements(id),
  lab_data_id uuid REFERENCES aibvm_lab_data(id),
  action_type text NOT NULL,
  action_details jsonb NOT NULL DEFAULT '{}',
  user_id uuid REFERENCES auth.users(id),
  timestamp timestamp with time zone DEFAULT now(),
  device_metadata jsonb DEFAULT '{}',
  app_version text,
  ai_model_version text,
  is_synced boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now()
);

-- Cloud sync status table
CREATE TABLE aibvm_sync_status (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_type text NOT NULL,
  record_id uuid NOT NULL,
  sync_status text DEFAULT 'pending' CHECK (sync_status IN ('pending', 'synced', 'failed', 'encrypted')),
  last_sync_attempt timestamp with time zone,
  sync_error text,
  encryption_status text DEFAULT 'encrypted',
  version_hash text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Validation dashboard metrics table
CREATE TABLE aibvm_validation_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  study_id text NOT NULL REFERENCES aibvm_participants(study_id),
  biomarker_type text NOT NULL,
  measurement_id uuid REFERENCES aibvm_measurements(id),
  lab_data_id uuid REFERENCES aibvm_lab_data(id),
  absolute_error numeric,
  relative_error numeric,
  bias numeric,
  is_outlier boolean DEFAULT false,
  outlier_reason text,
  model_drift_flag boolean DEFAULT false,
  calculated_at timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now()
);

-- Admin notifications table
CREATE TABLE aibvm_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_type text NOT NULL,
  severity text DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),
  title text NOT NULL,
  message text NOT NULL,
  study_id text REFERENCES aibvm_participants(study_id),
  related_measurement_id uuid REFERENCES aibvm_measurements(id),
  is_read boolean DEFAULT false,
  sent_to uuid[] DEFAULT '{}',
  created_at timestamp with time zone DEFAULT now(),
  resolved_at timestamp with time zone,
  resolved_by uuid REFERENCES auth.users(id)
);

-- Enable RLS on all tables
ALTER TABLE aibvm_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE aibvm_measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE aibvm_lab_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE aibvm_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE aibvm_sync_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE aibvm_validation_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE aibvm_notifications ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for Forecura email access only
CREATE POLICY "Forecura emails only - participants"
ON aibvm_participants FOR ALL
USING (
  auth.jwt() ->> 'email' LIKE '%@forecura.ai' OR 
  auth.jwt() ->> 'email' LIKE '%@trustr.ai'
);

CREATE POLICY "Forecura emails only - measurements"
ON aibvm_measurements FOR ALL
USING (
  auth.jwt() ->> 'email' LIKE '%@forecura.ai' OR 
  auth.jwt() ->> 'email' LIKE '%@trustr.ai'
);

CREATE POLICY "Forecura emails only - lab data"
ON aibvm_lab_data FOR ALL
USING (
  auth.jwt() ->> 'email' LIKE '%@forecura.ai' OR 
  auth.jwt() ->> 'email' LIKE '%@trustr.ai'
);

CREATE POLICY "Forecura emails only - audit logs"
ON aibvm_audit_logs FOR ALL
USING (
  auth.jwt() ->> 'email' LIKE '%@forecura.ai' OR 
  auth.jwt() ->> 'email' LIKE '%@trustr.ai'
);

CREATE POLICY "Forecura emails only - sync status"
ON aibvm_sync_status FOR ALL
USING (
  auth.jwt() ->> 'email' LIKE '%@forecura.ai' OR 
  auth.jwt() ->> 'email' LIKE '%@trustr.ai'
);

CREATE POLICY "Forecura emails only - validation metrics"
ON aibvm_validation_metrics FOR ALL
USING (
  auth.jwt() ->> 'email' LIKE '%@forecura.ai' OR 
  auth.jwt() ->> 'email' LIKE '%@trustr.ai'
);

CREATE POLICY "Forecura emails only - notifications"
ON aibvm_notifications FOR ALL
USING (
  auth.jwt() ->> 'email' LIKE '%@forecura.ai' OR 
  auth.jwt() ->> 'email' LIKE '%@trustr.ai'
);

-- Create indexes for better performance
CREATE INDEX idx_aibvm_participants_study_id ON aibvm_participants(study_id);
CREATE INDEX idx_aibvm_measurements_study_id ON aibvm_measurements(study_id);
CREATE INDEX idx_aibvm_measurements_biomarker_type ON aibvm_measurements(biomarker_type);
CREATE INDEX idx_aibvm_lab_data_study_id ON aibvm_lab_data(study_id);
CREATE INDEX idx_aibvm_audit_logs_study_id ON aibvm_audit_logs(study_id);
CREATE INDEX idx_aibvm_validation_metrics_study_id ON aibvm_validation_metrics(study_id);
CREATE INDEX idx_aibvm_notifications_created_at ON aibvm_notifications(created_at);

-- Create triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_aibvm_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_aibvm_participants_updated_at BEFORE UPDATE ON aibvm_participants FOR EACH ROW EXECUTE FUNCTION update_aibvm_updated_at_column();
CREATE TRIGGER update_aibvm_measurements_updated_at BEFORE UPDATE ON aibvm_measurements FOR EACH ROW EXECUTE FUNCTION update_aibvm_updated_at_column();
CREATE TRIGGER update_aibvm_lab_data_updated_at BEFORE UPDATE ON aibvm_lab_data FOR EACH ROW EXECUTE FUNCTION update_aibvm_updated_at_column();
CREATE TRIGGER update_aibvm_sync_status_updated_at BEFORE UPDATE ON aibvm_sync_status FOR EACH ROW EXECUTE FUNCTION update_aibvm_sync_status_updated_at();

-- Create function for sync status trigger
CREATE OR REPLACE FUNCTION update_aibvm_sync_status_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';