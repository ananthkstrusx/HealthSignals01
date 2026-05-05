-- SECURITY FIX: Add missing RLS policies for tables with RLS enabled but no policies

-- 1. agent_executions - Allow users to manage their agent executions
CREATE POLICY "Users can insert their agent executions"
ON public.agent_executions
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.elderly_agents
    WHERE elderly_agents.id = agent_executions.agent_id
    AND elderly_agents.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their agent executions"
ON public.agent_executions
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.elderly_agents
    WHERE elderly_agents.id = agent_executions.agent_id
    AND elderly_agents.user_id = auth.uid()
  )
);

-- 2. agentic_agent_results - Allow deletion for cleanup
CREATE POLICY "Users can delete their agent results"
ON public.agentic_agent_results
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.agentic_ai_workflows
    WHERE agentic_ai_workflows.id = agentic_agent_results.workflow_id
    AND agentic_ai_workflows.user_id = auth.uid()
  )
);

-- 3. agentic_ai_workflows - Allow deletion
CREATE POLICY "Users can delete their workflows"
ON public.agentic_ai_workflows
FOR DELETE
USING (auth.uid() = user_id);

-- 4. agentic_dermatology_results - Allow deletion
CREATE POLICY "Users can delete their dermatology results"
ON public.agentic_dermatology_results
FOR DELETE
USING (auth.uid() = user_id);

-- 5. agentic_dermatology_workflows - Allow deletion
CREATE POLICY "Users can delete their dermatology workflows"
ON public.agentic_dermatology_workflows
FOR DELETE
USING (auth.uid() = user_id);

-- 6. agentic_ecg_results - Allow deletion
CREATE POLICY "Users can delete their ECG results"
ON public.agentic_ecg_results
FOR DELETE
USING (auth.uid() = user_id);

-- 7. agentic_ecg_workflows - Allow deletion
CREATE POLICY "Users can delete their ECG workflows"
ON public.agentic_ecg_workflows
FOR DELETE
USING (auth.uid() = user_id);

-- 8. agentic_symptom_results - Allow deletion
CREATE POLICY "Users can delete their symptom results"
ON public.agentic_symptom_results
FOR DELETE
USING (auth.uid() = user_id);

-- 9. agentic_symptom_workflows - Allow deletion
CREATE POLICY "Users can delete their symptom workflows"
ON public.agentic_symptom_workflows
FOR DELETE
USING (auth.uid() = user_id);

-- 10. agentic_workflow_results - Allow deletion
CREATE POLICY "Users can delete their workflow results"
ON public.agentic_workflow_results
FOR DELETE
USING (auth.uid() = user_id);

-- 11. agentic_workflow_steps - Allow deletion
CREATE POLICY "Users can delete workflow steps"
ON public.agentic_workflow_steps
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.agentic_ai_workflows
    WHERE agentic_ai_workflows.id = agentic_workflow_steps.workflow_id
    AND agentic_ai_workflows.user_id = auth.uid()
  )
);

-- 12. ai_cancer_risk_trends - Allow updates and deletes
CREATE POLICY "Users can update their cancer risk trends"
ON public.ai_cancer_risk_trends
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their cancer risk trends"
ON public.ai_cancer_risk_trends
FOR DELETE
USING (auth.uid() = user_id);

-- Log security enhancement
INSERT INTO public.security_audit_log (
  user_id, action, resource_type, resource_id, details
) VALUES (
  auth.uid(),
  'rls_policies_added',
  'database_security',
  'missing_policies_fix',
  jsonb_build_object(
    'tables_affected', 12,
    'policies_added', 15,
    'security_level', 'CRITICAL',
    'timestamp', now()
  )
);