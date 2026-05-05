-- Add AI service-specific fields to patient_medical_team_consents
ALTER TABLE public.patient_medical_team_consents 
ADD COLUMN IF NOT EXISTS ai_service_key TEXT,
ADD COLUMN IF NOT EXISTS grantee_role TEXT DEFAULT 'physician';

-- Add comment for documentation
COMMENT ON COLUMN public.patient_medical_team_consents.ai_service_key IS 'Specific AI service this consent applies to (null = all services)';
COMMENT ON COLUMN public.patient_medical_team_consents.grantee_role IS 'Role of the consent grantee: physician, nurse, family_member';

-- Update the unique constraint to include ai_service_key
ALTER TABLE public.patient_medical_team_consents 
DROP CONSTRAINT IF EXISTS patient_medical_team_consents_patient_id_medical_team_membe_key;

-- Create new unique constraint including ai_service_key
CREATE UNIQUE INDEX IF NOT EXISTS idx_consent_unique_patient_member_service 
ON public.patient_medical_team_consents (patient_id, medical_team_member_id, COALESCE(ai_service_key, 'all_services'));

-- Insert AI Services into application_pages if they don't exist
INSERT INTO public.application_pages (page_key, page_name, page_description, category, route_path)
VALUES 
  ('vitalfusion_ai', 'VitalFusion AI', 'Real-time vital signs and biomarker analysis via rPPG', 'AI Services', '/ai/vitalfusion'),
  ('ai_ecg', 'AI ECG', 'AI-powered electrocardiogram analysis', 'AI Services', '/ai/ecg'),
  ('ai_respiratory', 'AI Respiratory Dynamics', 'Respiratory pattern analysis using FRDE engine', 'AI Services', '/org/respiratory-dynamics'),
  ('ai_biomarkers', 'AI Biomarkers', 'Blood biomarker estimation from facial analysis', 'AI Services', '/ai/biomarkers'),
  ('ai_genomics', 'AI Genomics', 'Genetic risk analysis and pharmacogenomics', 'AI Services', '/ai/genomics'),
  ('ai_cancer', 'AI Cancer Intelligence', 'Cancer risk assessment and early detection', 'AI Services', '/ai/cancer-intelligence'),
  ('ai_dermatology', 'AI Dermatology', 'Skin condition analysis and monitoring', 'AI Services', '/ai/dermatology'),
  ('ai_cognitive', 'AI Cognitive', 'Cognitive function assessment and monitoring', 'AI Services', '/ai/cognitive'),
  ('twinsphere', 'TwinSphere', 'Digital twin physiological modeling and predictions', 'AI Services', '/ai/twinsphere'),
  ('ai_wound', 'AI Wound Management', 'Wound assessment and healing progress tracking', 'AI Services', '/ai/wound-management'),
  ('ai_ophthalmology', 'AI Ophthalmology', 'Eye health analysis and retinal screening', 'AI Services', '/ai/ophthalmology'),
  ('ai_ent', 'AI ENT', 'Ear, nose, and throat analysis', 'AI Services', '/ai/ent'),
  ('senior_care_hub', 'Senior Care Hub', 'Comprehensive senior health monitoring', 'AI Services', '/senior-care-hub'),
  ('forecura_monitoring', 'Forecura Monitoring', 'Bedside device monitoring and validation', 'AI Services', '/forecura-monitoring')
ON CONFLICT (page_key) DO UPDATE SET
  page_name = EXCLUDED.page_name,
  page_description = EXCLUDED.page_description,
  category = EXCLUDED.category,
  route_path = EXCLUDED.route_path;

-- Create consent audit log table for HIPAA/PDPA compliance
CREATE TABLE IF NOT EXISTS public.consent_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consent_id UUID REFERENCES public.patient_medical_team_consents(id) ON DELETE SET NULL,
  patient_id UUID NOT NULL,
  grantee_id UUID NOT NULL,
  action TEXT NOT NULL, -- 'granted', 'revoked', 'expired', 'modified'
  ai_service_key TEXT,
  grantee_role TEXT,
  consent_type TEXT,
  data_categories TEXT[],
  notes TEXT,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on audit log
ALTER TABLE public.consent_audit_log ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own consent audit log
CREATE POLICY "Users can view own consent audit log"
ON public.consent_audit_log
FOR SELECT
USING (auth.uid() = patient_id OR auth.uid() = grantee_id);

-- Policy: Only system can insert audit logs (via service role)
CREATE POLICY "System can insert audit logs"
ON public.consent_audit_log
FOR INSERT
WITH CHECK (true);

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_consent_audit_patient ON public.consent_audit_log(patient_id);
CREATE INDEX IF NOT EXISTS idx_consent_audit_grantee ON public.consent_audit_log(grantee_id);
CREATE INDEX IF NOT EXISTS idx_consent_ai_service ON public.patient_medical_team_consents(ai_service_key);