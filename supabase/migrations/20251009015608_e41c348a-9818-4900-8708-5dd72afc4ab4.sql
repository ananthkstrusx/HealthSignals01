-- Create enum for report types
CREATE TYPE public.report_type AS ENUM (
  'clinical_summary',
  'regulatory_filing',
  'patient_narrative',
  'advisor_brief',
  'biomarker_narrative'
);

-- Create enum for workflow status
CREATE TYPE public.workflow_status AS ENUM (
  'pending',
  'processing',
  'completed',
  'failed'
);

-- Create agentic_reports table
CREATE TABLE public.agentic_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_type public.report_type NOT NULL,
  patient_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  generated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  organization_id UUID,
  report_content JSONB NOT NULL DEFAULT '{}'::jsonb,
  report_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  visible_to_patient BOOLEAN NOT NULL DEFAULT false,
  authorized_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  authorization_timestamp TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create report_templates table
CREATE TABLE public.report_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_name TEXT NOT NULL,
  report_type public.report_type NOT NULL,
  template_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  organization_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create report_generation_workflows table
CREATE TABLE public.report_generation_workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES public.agentic_reports(id) ON DELETE CASCADE NOT NULL,
  workflow_status public.workflow_status NOT NULL DEFAULT 'pending',
  agent_execution_log JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create report_visibility_audit table
CREATE TABLE public.report_visibility_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES public.agentic_reports(id) ON DELETE CASCADE NOT NULL,
  action TEXT NOT NULL,
  performed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL NOT NULL,
  patient_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.agentic_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_generation_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_visibility_audit ENABLE ROW LEVEL SECURITY;

-- RLS Policies for agentic_reports
CREATE POLICY "Users can view their own reports"
  ON public.agentic_reports
  FOR SELECT
  USING (
    auth.uid() = patient_id OR
    auth.uid() = generated_by OR
    public.is_admin_or_super_user() OR
    (visible_to_patient = true AND auth.uid() = patient_id) OR
    public.can_access_patient_data(patient_id)
  );

CREATE POLICY "Authorized users can insert reports"
  ON public.agentic_reports
  FOR INSERT
  WITH CHECK (
    auth.uid() = generated_by AND
    (public.is_medical_professional() OR public.is_admin_or_super_user())
  );

CREATE POLICY "Authorized users can update reports"
  ON public.agentic_reports
  FOR UPDATE
  USING (
    auth.uid() = generated_by OR
    public.is_admin_or_super_user()
  );

CREATE POLICY "Authorized users can delete reports"
  ON public.agentic_reports
  FOR DELETE
  USING (
    auth.uid() = generated_by OR
    public.is_admin_or_super_user()
  );

-- RLS Policies for report_templates
CREATE POLICY "Everyone can view default templates"
  ON public.report_templates
  FOR SELECT
  USING (
    is_default = true OR
    auth.uid() = created_by OR
    public.is_admin_or_super_user()
  );

CREATE POLICY "Authorized users can create templates"
  ON public.report_templates
  FOR INSERT
  WITH CHECK (
    auth.uid() = created_by AND
    (public.is_medical_professional() OR public.is_admin_or_super_user())
  );

CREATE POLICY "Authorized users can update their templates"
  ON public.report_templates
  FOR UPDATE
  USING (
    auth.uid() = created_by OR
    public.is_admin_or_super_user()
  );

CREATE POLICY "Authorized users can delete their templates"
  ON public.report_templates
  FOR DELETE
  USING (
    auth.uid() = created_by OR
    public.is_admin_or_super_user()
  );

-- RLS Policies for report_generation_workflows
CREATE POLICY "Authorized users can view workflows"
  ON public.report_generation_workflows
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.agentic_reports
      WHERE agentic_reports.id = report_generation_workflows.report_id
      AND (
        auth.uid() = agentic_reports.generated_by OR
        auth.uid() = agentic_reports.patient_id OR
        public.is_admin_or_super_user()
      )
    )
  );

CREATE POLICY "Authorized users can insert workflows"
  ON public.report_generation_workflows
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.agentic_reports
      WHERE agentic_reports.id = report_generation_workflows.report_id
      AND auth.uid() = agentic_reports.generated_by
    )
  );

CREATE POLICY "Authorized users can update workflows"
  ON public.report_generation_workflows
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.agentic_reports
      WHERE agentic_reports.id = report_generation_workflows.report_id
      AND (auth.uid() = agentic_reports.generated_by OR public.is_admin_or_super_user())
    )
  );

-- RLS Policies for report_visibility_audit
CREATE POLICY "Admins can view all audit logs"
  ON public.report_visibility_audit
  FOR SELECT
  USING (public.is_admin_or_super_user());

CREATE POLICY "System can insert audit logs"
  ON public.report_visibility_audit
  FOR INSERT
  WITH CHECK (true);

-- Database Functions
CREATE OR REPLACE FUNCTION public.authorize_report_visibility(
  p_report_id UUID,
  p_patient_id UUID,
  p_authorized_by UUID,
  p_authorize BOOLEAN
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Update report visibility
  UPDATE public.agentic_reports
  SET 
    visible_to_patient = p_authorize,
    authorized_by = CASE WHEN p_authorize THEN p_authorized_by ELSE NULL END,
    authorization_timestamp = CASE WHEN p_authorize THEN now() ELSE NULL END,
    updated_at = now()
  WHERE id = p_report_id;
  
  -- Log audit trail
  INSERT INTO public.report_visibility_audit (
    report_id,
    action,
    performed_by,
    patient_id,
    details
  ) VALUES (
    p_report_id,
    CASE WHEN p_authorize THEN 'authorized' ELSE 'revoked' END,
    p_authorized_by,
    p_patient_id,
    jsonb_build_object(
      'visible_to_patient', p_authorize,
      'timestamp', now()
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.check_report_access(
  p_report_id UUID,
  p_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_has_access BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.agentic_reports
    WHERE id = p_report_id
    AND (
      patient_id = p_user_id OR
      generated_by = p_user_id OR
      (visible_to_patient = true AND patient_id = p_user_id)
    )
  ) INTO v_has_access;
  
  -- Also check if user is admin or has patient access
  IF NOT v_has_access THEN
    SELECT public.is_admin_or_super_user() OR
           EXISTS (
             SELECT 1 FROM public.agentic_reports
             WHERE id = p_report_id
             AND public.can_access_patient_data(patient_id)
           ) INTO v_has_access;
  END IF;
  
  RETURN v_has_access;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_user_report_permissions(p_user_id UUID)
RETURNS TABLE(
  can_generate_reports BOOLEAN,
  can_authorize_visibility BOOLEAN,
  allowed_report_types TEXT[]
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    (public.is_medical_professional() OR public.is_admin_or_super_user()) as can_generate_reports,
    (public.is_medical_professional() OR public.is_admin_or_super_user()) as can_authorize_visibility,
    CASE 
      WHEN public.is_admin_or_super_user() THEN 
        ARRAY['clinical_summary', 'regulatory_filing', 'patient_narrative', 'advisor_brief', 'biomarker_narrative']
      WHEN public.is_medical_professional() THEN
        ARRAY['clinical_summary', 'patient_narrative', 'biomarker_narrative']
      ELSE
        ARRAY[]::TEXT[]
    END as allowed_report_types;
END;
$$;

-- Create triggers for updated_at
CREATE OR REPLACE FUNCTION public.update_report_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_agentic_reports_updated_at
  BEFORE UPDATE ON public.agentic_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.update_report_updated_at();

CREATE TRIGGER update_report_templates_updated_at
  BEFORE UPDATE ON public.report_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_report_updated_at();

CREATE TRIGGER update_report_generation_workflows_updated_at
  BEFORE UPDATE ON public.report_generation_workflows
  FOR EACH ROW
  EXECUTE FUNCTION public.update_report_updated_at();

-- Insert default templates
INSERT INTO public.report_templates (template_name, report_type, is_default, template_config) VALUES
('Default Clinical Summary', 'clinical_summary', true, '{
  "sections": ["patient_demographics", "vitals_summary", "biomarkers", "flagged_trends", "clinical_recommendations"],
  "format": "soap_notes",
  "prompts": {
    "system": "You are a clinical documentation AI. Summarize patient data for physician review.",
    "user_template": "Generate a clinical summary for patient with vitals: {{vitals}}, biomarkers: {{biomarkers}}, interventions: {{interventions}}, flagged trends: {{flags}}. Highlight abnormal values, concerning trends, and clinical decision points."
  }
}'::jsonb),
('Default Regulatory Filing', 'regulatory_filing', true, '{
  "sections": ["trial_overview", "adverse_events", "device_performance", "compliance_attestation"],
  "format": "regulatory",
  "compliance": ["CDSCO Form 44", "FDA 21 CFR Part 11", "ISO 13485"],
  "prompts": {
    "system": "You are a regulatory documentation specialist. Generate compliant summaries for device trials.",
    "user_template": "Create regulatory filing summary for trial data: {{trial_data}}, adverse events: {{adverse_events}}, device metrics: {{device_metrics}}. Include risk classification and compliance attestations."
  }
}'::jsonb),
('Default Patient Narrative', 'patient_narrative', true, '{
  "sections": ["health_overview", "vitals_explained", "biomarkers_interpreted", "trends_summary", "next_steps"],
  "format": "conversational",
  "tone": "reassuring",
  "prompts": {
    "system": "You are a patient education AI. Explain medical data in simple, reassuring language.",
    "user_template": "Explain health data: vitals {{vitals}}, biomarkers {{biomarkers}}, trends {{trends}}, risks {{risks}}. Use simple language, include what it means, why it matters, and next steps."
  }
}'::jsonb),
('Default Advisor Brief', 'advisor_brief', true, '{
  "sections": ["executive_summary", "operational_metrics", "compliance_status", "financial_highlights", "growth_indicators"],
  "format": "executive",
  "prompts": {
    "system": "You are a business intelligence AI for healthcare analytics.",
    "user_template": "Generate advisor brief with operational metrics: {{ops_metrics}}, compliance: {{compliance}}, financials: {{financials}}, growth: {{growth}}. Format for board of advisors and investors."
  }
}'::jsonb),
('Default Biomarker Narrative', 'biomarker_narrative', true, '{
  "sections": ["biomarker_overview", "clinical_context", "layman_explanation", "risk_zones", "trending_analysis"],
  "format": "dual_layer",
  "prompts": {
    "system": "You are a clinical interpretation AI specializing in biomarker analysis.",
    "user_template": "Interpret biomarker panel: {{biomarker_data}}, ranges: {{ranges}}, trends: {{trends}}, risk zones: {{risk_zones}}. Provide clinical context and layman explanation. Flag values in risk zones."
  }
}'::jsonb);