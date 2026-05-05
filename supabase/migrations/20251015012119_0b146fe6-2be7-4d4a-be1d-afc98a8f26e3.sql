-- ========================================
-- GCP COMPLIANCE CERTIFICATION SYSTEM
-- Forecura AI Biomarkers Validation Module
-- ========================================

-- 1. GCP Compliance Checklist Items
CREATE TABLE public.gcp_checklist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL, -- training, protocol, consent, data_integrity, device_management, monitoring, sdv, ae_sae, calibration, qa
  item_code TEXT NOT NULL UNIQUE,
  item_description TEXT NOT NULL,
  mandatory BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. Study Site Configuration
CREATE TABLE public.study_sites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_name TEXT NOT NULL,
  site_code TEXT NOT NULL UNIQUE,
  principal_investigator_id UUID REFERENCES auth.users(id),
  organization_id UUID,
  status TEXT DEFAULT 'active', -- active, closed, suspended
  activation_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. GCP Compliance Checklist Responses
CREATE TABLE public.gcp_checklist_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  study_site_id UUID NOT NULL REFERENCES public.study_sites(id) ON DELETE CASCADE,
  checklist_item_id UUID NOT NULL REFERENCES public.gcp_checklist_items(id) ON DELETE CASCADE,
  status TEXT NOT NULL, -- compliant, non_compliant, not_applicable, pending
  checked_by UUID REFERENCES auth.users(id),
  checked_role TEXT, -- cra, qa, pi
  checked_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  supporting_file_urls JSONB DEFAULT '[]'::jsonb,
  audit_trail JSONB DEFAULT '[]'::jsonb, -- [{user_id, role, timestamp, action, notes}]
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(study_site_id, checklist_item_id)
);

-- 4. SOP Documents
CREATE TABLE public.sop_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sop_code TEXT NOT NULL,
  title TEXT NOT NULL,
  version TEXT NOT NULL,
  effective_date TIMESTAMP WITH TIME ZONE,
  author_id UUID REFERENCES auth.users(id),
  approved_by_qa UUID REFERENCES auth.users(id),
  approved_by_pi UUID REFERENCES auth.users(id),
  qa_approval_date TIMESTAMP WITH TIME ZONE,
  pi_approval_date TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'draft', -- draft, under_review, approved, obsolete
  file_path TEXT,
  file_hash TEXT, -- SHA-256 for integrity
  change_history JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(sop_code, version)
);

-- 5. PI Certification Records
CREATE TABLE public.pi_certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  study_site_id UUID NOT NULL REFERENCES public.study_sites(id) ON DELETE CASCADE,
  pi_id UUID NOT NULL REFERENCES auth.users(id),
  certification_date TIMESTAMP WITH TIME ZONE,
  completion_percentage NUMERIC DEFAULT 0,
  training_complete BOOLEAN DEFAULT false,
  sdv_complete BOOLEAN DEFAULT false,
  deviations_resolved BOOLEAN DEFAULT false,
  ae_logs_complete BOOLEAN DEFAULT false,
  digital_signature TEXT,
  signature_timestamp TIMESTAMP WITH TIME ZONE,
  certificate_file_path TEXT,
  certificate_hash TEXT,
  qr_code_url TEXT,
  status TEXT DEFAULT 'pending', -- pending, certified, revoked
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(study_site_id, pi_id)
);

-- 6. Compliance Reports
CREATE TABLE public.compliance_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  study_site_id UUID REFERENCES public.study_sites(id) ON DELETE CASCADE,
  report_type TEXT NOT NULL, -- weekly_summary, closeout_certificate, deviation_report
  report_period_start TIMESTAMP WITH TIME ZONE,
  report_period_end TIMESTAMP WITH TIME ZONE,
  generated_by UUID REFERENCES auth.users(id),
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  file_path TEXT,
  file_hash TEXT,
  report_data JSONB DEFAULT '{}'::jsonb,
  status TEXT DEFAULT 'generated', -- generated, reviewed, submitted
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 7. ALCOA+ Audit Logs
CREATE TABLE public.alcoa_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  record_type TEXT NOT NULL,
  record_id UUID NOT NULL,
  operator_id UUID REFERENCES auth.users(id),
  operation TEXT NOT NULL, -- create, update, delete, view
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT now(),
  ai_version TEXT,
  consent_token TEXT,
  data_hash TEXT,
  immutable BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 8. Deviation Reports
CREATE TABLE public.deviation_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  study_site_id UUID REFERENCES public.study_sites(id) ON DELETE CASCADE,
  deviation_type TEXT NOT NULL, -- protocol, gcp, regulatory
  severity TEXT NOT NULL, -- minor, major, critical
  description TEXT NOT NULL,
  identified_by UUID REFERENCES auth.users(id),
  identified_date TIMESTAMP WITH TIME ZONE,
  corrective_action TEXT,
  preventive_action TEXT,
  capa_owner UUID REFERENCES auth.users(id),
  status TEXT DEFAULT 'open', -- open, under_review, resolved, closed
  resolution_date TIMESTAMP WITH TIME ZONE,
  supporting_files JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 9. Training Records
CREATE TABLE public.training_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  study_site_id UUID REFERENCES public.study_sites(id),
  training_type TEXT NOT NULL, -- gcp, protocol, device, software
  training_title TEXT NOT NULL,
  completion_date TIMESTAMP WITH TIME ZONE,
  expiry_date TIMESTAMP WITH TIME ZONE,
  certificate_url TEXT,
  trainer_name TEXT,
  status TEXT DEFAULT 'completed', -- completed, expired, pending
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 10. Calibration Logs
CREATE TABLE public.calibration_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  study_site_id UUID REFERENCES public.study_sites(id),
  device_type TEXT NOT NULL,
  device_serial_number TEXT NOT NULL,
  calibration_date TIMESTAMP WITH TIME ZONE NOT NULL,
  next_calibration_date TIMESTAMP WITH TIME ZONE,
  performed_by UUID REFERENCES auth.users(id),
  calibration_result TEXT, -- pass, fail
  certificate_url TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.gcp_checklist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gcp_checklist_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sop_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pi_certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compliance_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alcoa_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deviation_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calibration_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Checklist Items: Read-only for all authenticated users
CREATE POLICY "checklist_items_select_all" ON public.gcp_checklist_items
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "checklist_items_admin_manage" ON public.gcp_checklist_items
  FOR ALL TO authenticated USING (is_admin_or_super_user());

-- Study Sites: Accessible to site team and admins
CREATE POLICY "study_sites_select_team" ON public.study_sites
  FOR SELECT TO authenticated USING (
    is_admin_or_super_user() OR 
    principal_investigator_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_id = auth.uid() AND role IN ('medical_provider', 'ml_researcher')
    )
  );

CREATE POLICY "study_sites_admin_manage" ON public.study_sites
  FOR ALL TO authenticated USING (is_admin_or_super_user());

-- Checklist Responses: Site team and admins
CREATE POLICY "checklist_responses_select" ON public.gcp_checklist_responses
  FOR SELECT TO authenticated USING (
    is_admin_or_super_user() OR
    EXISTS (
      SELECT 1 FROM public.study_sites ss 
      WHERE ss.id = study_site_id AND (ss.principal_investigator_id = auth.uid() OR is_medical_professional())
    )
  );

CREATE POLICY "checklist_responses_insert" ON public.gcp_checklist_responses
  FOR INSERT TO authenticated WITH CHECK (
    is_admin_or_super_user() OR is_medical_professional()
  );

CREATE POLICY "checklist_responses_update" ON public.gcp_checklist_responses
  FOR UPDATE TO authenticated USING (
    is_admin_or_super_user() OR is_medical_professional()
  );

-- SOP Documents: Controlled access
CREATE POLICY "sop_select_authorized" ON public.sop_documents
  FOR SELECT TO authenticated USING (
    is_admin_or_super_user() OR is_medical_professional()
  );

CREATE POLICY "sop_admin_manage" ON public.sop_documents
  FOR ALL TO authenticated USING (is_admin_or_super_user());

-- PI Certifications: PI and admins
CREATE POLICY "pi_cert_select" ON public.pi_certifications
  FOR SELECT TO authenticated USING (
    is_admin_or_super_user() OR pi_id = auth.uid()
  );

CREATE POLICY "pi_cert_update" ON public.pi_certifications
  FOR UPDATE TO authenticated USING (
    is_admin_or_super_user() OR (pi_id = auth.uid() AND status = 'pending')
  );

CREATE POLICY "pi_cert_insert" ON public.pi_certifications
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_super_user());

-- Compliance Reports: Admins and medical staff
CREATE POLICY "compliance_reports_select" ON public.compliance_reports
  FOR SELECT TO authenticated USING (
    is_admin_or_super_user() OR is_medical_professional()
  );

CREATE POLICY "compliance_reports_admin_manage" ON public.compliance_reports
  FOR ALL TO authenticated USING (is_admin_or_super_user());

-- ALCOA Audit Logs: Read-only for admins
CREATE POLICY "alcoa_logs_select_admin" ON public.alcoa_audit_logs
  FOR SELECT TO authenticated USING (is_admin_or_super_user());

CREATE POLICY "alcoa_logs_insert_all" ON public.alcoa_audit_logs
  FOR INSERT TO authenticated WITH CHECK (true);

-- Deviation Reports: Site team and admins
CREATE POLICY "deviation_select" ON public.deviation_reports
  FOR SELECT TO authenticated USING (
    is_admin_or_super_user() OR is_medical_professional()
  );

CREATE POLICY "deviation_manage" ON public.deviation_reports
  FOR ALL TO authenticated USING (
    is_admin_or_super_user() OR is_medical_professional()
  );

-- Training Records: Own records and admins
CREATE POLICY "training_select_own" ON public.training_records
  FOR SELECT TO authenticated USING (
    is_admin_or_super_user() OR user_id = auth.uid()
  );

CREATE POLICY "training_admin_manage" ON public.training_records
  FOR ALL TO authenticated USING (is_admin_or_super_user());

-- Calibration Logs: Medical staff and admins
CREATE POLICY "calibration_select" ON public.calibration_logs
  FOR SELECT TO authenticated USING (
    is_admin_or_super_user() OR is_medical_professional()
  );

CREATE POLICY "calibration_manage" ON public.calibration_logs
  FOR ALL TO authenticated USING (
    is_admin_or_super_user() OR is_medical_professional()
  );

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_gcp_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER update_gcp_checklist_items_updated_at BEFORE UPDATE ON public.gcp_checklist_items
  FOR EACH ROW EXECUTE FUNCTION update_gcp_updated_at();

CREATE TRIGGER update_study_sites_updated_at BEFORE UPDATE ON public.study_sites
  FOR EACH ROW EXECUTE FUNCTION update_gcp_updated_at();

CREATE TRIGGER update_gcp_checklist_responses_updated_at BEFORE UPDATE ON public.gcp_checklist_responses
  FOR EACH ROW EXECUTE FUNCTION update_gcp_updated_at();

CREATE TRIGGER update_sop_documents_updated_at BEFORE UPDATE ON public.sop_documents
  FOR EACH ROW EXECUTE FUNCTION update_gcp_updated_at();

CREATE TRIGGER update_pi_certifications_updated_at BEFORE UPDATE ON public.pi_certifications
  FOR EACH ROW EXECUTE FUNCTION update_gcp_updated_at();

CREATE TRIGGER update_compliance_reports_updated_at BEFORE UPDATE ON public.compliance_reports
  FOR EACH ROW EXECUTE FUNCTION update_gcp_updated_at();

CREATE TRIGGER update_deviation_reports_updated_at BEFORE UPDATE ON public.deviation_reports
  FOR EACH ROW EXECUTE FUNCTION update_gcp_updated_at();

CREATE TRIGGER update_training_records_updated_at BEFORE UPDATE ON public.training_records
  FOR EACH ROW EXECUTE FUNCTION update_gcp_updated_at();

CREATE TRIGGER update_calibration_logs_updated_at BEFORE UPDATE ON public.calibration_logs
  FOR EACH ROW EXECUTE FUNCTION update_gcp_updated_at();

-- Insert initial GCP checklist items
INSERT INTO public.gcp_checklist_items (category, item_code, item_description, mandatory) VALUES
  ('training', 'TRN-001', 'GCP training completed for all site personnel', true),
  ('training', 'TRN-002', 'Protocol-specific training documented', true),
  ('training', 'TRN-003', 'Device/software training certificates on file', true),
  ('protocol', 'PROT-001', 'Protocol approved by ethics committee', true),
  ('protocol', 'PROT-002', 'Protocol deviations documented and resolved', true),
  ('consent', 'CONS-001', 'Informed consent process validated', true),
  ('consent', 'CONS-002', 'Consent forms signed and dated', true),
  ('data_integrity', 'DI-001', 'Source data verification completed', true),
  ('data_integrity', 'DI-002', 'ALCOA+ principles verified', true),
  ('data_integrity', 'DI-003', 'Audit trail complete and immutable', true),
  ('device_management', 'DEV-001', 'Device calibration certificates current', true),
  ('device_management', 'DEV-002', 'Device maintenance logs up to date', true),
  ('monitoring', 'MON-001', 'Regular monitoring visits completed', true),
  ('monitoring', 'MON-002', 'Monitoring reports filed', true),
  ('sdv', 'SDV-001', 'Source data verification performed for 100% of records', true),
  ('sdv', 'SDV-002', 'SDV discrepancies documented and resolved', true),
  ('ae_sae', 'AE-001', 'Adverse events documented and reported', true),
  ('ae_sae', 'AE-002', 'Serious adverse events reported within timelines', true),
  ('calibration', 'CAL-001', 'All devices calibrated per schedule', true),
  ('calibration', 'CAL-002', 'Calibration certificates archived', true),
  ('qa', 'QA-001', 'Quality assurance audit completed', true),
  ('qa', 'QA-002', 'CAPA (Corrective and Preventive Action) plan implemented', true)
ON CONFLICT (item_code) DO NOTHING;