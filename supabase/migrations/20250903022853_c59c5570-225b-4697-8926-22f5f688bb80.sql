-- CRITICAL SECURITY FIX: Implement Row Level Security for patient medical data
-- Part 1: Enable RLS on sensitive tables

-- Enable RLS on tables that contain sensitive patient medical data
ALTER TABLE public.agentic_workflow_steps ENABLE ROW LEVEL SECURITY;

-- Update existing policy for agentic_workflow_steps to be more restrictive
DROP POLICY IF EXISTS "Users can view workflow steps for their workflows" ON public.agentic_workflow_steps;
DROP POLICY IF EXISTS "System can manage workflow steps" ON public.agentic_workflow_steps;

CREATE POLICY "Users can view their own workflow steps" ON public.agentic_workflow_steps
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.agentic_ai_workflows 
      WHERE agentic_ai_workflows.id = agentic_workflow_steps.workflow_id 
      AND agentic_ai_workflows.user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert workflow steps" ON public.agentic_workflow_steps
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "System can update workflow steps" ON public.agentic_workflow_steps
  FOR UPDATE
  USING (true);

-- Protect system configuration tables
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin access only for permissions" ON public.permissions
  FOR ALL
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());