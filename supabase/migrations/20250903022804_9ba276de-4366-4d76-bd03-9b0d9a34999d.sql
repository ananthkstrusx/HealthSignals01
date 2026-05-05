-- CRITICAL SECURITY FIX: Implement Row Level Security for patient medical data
-- This migration addresses the security vulnerability where sensitive patient data
-- was publicly accessible without proper authentication and authorization controls.

-- Enable RLS on tables that contain sensitive patient medical data
ALTER TABLE IF EXISTS public.agentic_workflow_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.billing_prep ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.care_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.device_provisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.langgraph_workflows ENABLE ROW LEVEL SECURITY;

-- Security policies for agentic_workflow_steps
-- Only allow users to access workflow steps for their own workflows
DROP POLICY IF EXISTS "Users can view workflow steps for their workflows" ON public.agentic_workflow_steps;
CREATE POLICY "Users can view their own workflow steps" ON public.agentic_workflow_steps
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.agentic_ai_workflows 
      WHERE agentic_ai_workflows.id = agentic_workflow_steps.workflow_id 
      AND agentic_ai_workflows.user_id = auth.uid()
    )
  );

-- Security policies for billing_prep (if exists)
-- Only allow users to access their own billing data or authorized medical staff
CREATE POLICY IF NOT EXISTS "Users can view their own billing data" ON public.billing_prep
  FOR SELECT
  USING (
    user_id = auth.uid() OR
    public.is_admin_or_super_user() OR
    public.is_medical_staff()
  );

CREATE POLICY IF NOT EXISTS "Users can insert their own billing data" ON public.billing_prep
  FOR INSERT
  WITH CHECK (
    user_id = auth.uid() OR
    public.is_admin_or_super_user() OR
    public.is_medical_staff()
  );

CREATE POLICY IF NOT EXISTS "Medical staff can update billing data" ON public.billing_prep
  FOR UPDATE
  USING (
    user_id = auth.uid() OR
    public.is_admin_or_super_user() OR
    public.is_medical_staff()
  );

-- Security policies for care_plans (if exists)
-- Only allow users to access their own care plans or authorized medical staff
CREATE POLICY IF NOT EXISTS "Users can view their own care plans" ON public.care_plans
  FOR SELECT
  USING (
    patient_id = auth.uid() OR
    public.is_admin_or_super_user() OR
    public.is_medical_staff()
  );

CREATE POLICY IF NOT EXISTS "Medical staff can manage care plans" ON public.care_plans
  FOR ALL
  USING (
    public.is_admin_or_super_user() OR
    public.is_medical_staff()
  )
  WITH CHECK (
    public.is_admin_or_super_user() OR
    public.is_medical_staff()
  );

-- Security policies for device_provisions (if exists)
-- Only allow users to access their own device provisions or authorized staff
CREATE POLICY IF NOT EXISTS "Users can view their own device provisions" ON public.device_provisions
  FOR SELECT
  USING (
    user_id = auth.uid() OR
    public.is_admin_or_super_user()
  );

CREATE POLICY IF NOT EXISTS "Users can manage their own device provisions" ON public.device_provisions
  FOR ALL
  USING (
    user_id = auth.uid() OR
    public.is_admin_or_super_user()
  )
  WITH CHECK (
    user_id = auth.uid() OR
    public.is_admin_or_super_user()
  );

-- Security policies for langgraph_workflows (if exists)
-- Only allow users to access their own workflows
CREATE POLICY IF NOT EXISTS "Users can view their own langgraph workflows" ON public.langgraph_workflows
  FOR SELECT
  USING (
    user_id = auth.uid() OR
    public.is_admin_or_super_user()
  );

CREATE POLICY IF NOT EXISTS "Users can manage their own langgraph workflows" ON public.langgraph_workflows
  FOR ALL
  USING (
    user_id = auth.uid() OR
    public.is_admin_or_super_user()
  )
  WITH CHECK (
    user_id = auth.uid() OR
    public.is_admin_or_super_user()
  );

-- Additional security for system configuration tables
-- Restrict access to configuration data to authorized administrators only
ALTER TABLE IF EXISTS public.synergetics_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sla_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.language_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.pulmonary_reference_ranges ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.forecura_multimodal_questions ENABLE ROW LEVEL SECURITY;

-- System configuration policies - admin access only
CREATE POLICY IF NOT EXISTS "Admin access only for synergetics_agents" ON public.synergetics_agents
  FOR ALL
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY IF NOT EXISTS "Admin access only for sla_definitions" ON public.sla_definitions
  FOR ALL
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY IF NOT EXISTS "Admin access only for permissions" ON public.permissions
  FOR ALL
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY IF NOT EXISTS "Admin access only for language_mappings" ON public.language_mappings
  FOR ALL
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY IF NOT EXISTS "Read-only access for pulmonary_reference_ranges" ON public.pulmonary_reference_ranges
  FOR SELECT
  USING (true);

CREATE POLICY IF NOT EXISTS "Admin write access for pulmonary_reference_ranges" ON public.pulmonary_reference_ranges
  FOR INSERT, UPDATE, DELETE
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY IF NOT EXISTS "Read-only access for forecura_multimodal_questions" ON public.forecura_multimodal_questions
  FOR SELECT
  USING (true);

CREATE POLICY IF NOT EXISTS "Admin write access for forecura_multimodal_questions" ON public.forecura_multimodal_questions
  FOR INSERT, UPDATE, DELETE
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());

-- Grant necessary permissions for RLS to work properly
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO anon;

-- Security comment for documentation
COMMENT ON SCHEMA public IS 'Public schema with Row Level Security policies implemented to protect patient medical data and system configuration';