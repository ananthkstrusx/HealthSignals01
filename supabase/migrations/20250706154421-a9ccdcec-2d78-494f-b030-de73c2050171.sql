
-- Create table for agentic cognitive workflows
CREATE TABLE public.agentic_cognitive_workflows (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  session_name TEXT NOT NULL DEFAULT 'Agentic Cognitive Analysis',
  workflow_status TEXT NOT NULL DEFAULT 'pending' CHECK (workflow_status IN ('pending', 'processing', 'completed', 'failed', 'calibrating')),
  input_data JSONB NOT NULL DEFAULT '{}',
  workflow_config JSONB NOT NULL DEFAULT '{}',
  completed_at TIMESTAMP WITH TIME ZONE,
  error_details TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for agentic cognitive workflow steps (LangGraph nodes)
CREATE TABLE public.agentic_cognitive_workflow_steps (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workflow_id UUID NOT NULL REFERENCES public.agentic_cognitive_workflows(id) ON DELETE CASCADE,
  step_name TEXT NOT NULL,
  step_type TEXT NOT NULL,
  step_order INTEGER NOT NULL,
  step_status TEXT NOT NULL DEFAULT 'pending' CHECK (step_status IN ('pending', 'processing', 'completed', 'failed', 'retrying')),
  input_data JSONB DEFAULT '{}',
  output_data JSONB DEFAULT '{}',
  agent_reasoning TEXT,
  execution_time_ms INTEGER,
  pytorch_diagnostics JSONB DEFAULT '{}',
  fairness_metrics JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for agentic cognitive results
CREATE TABLE public.agentic_cognitive_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workflow_id UUID NOT NULL REFERENCES public.agentic_cognitive_workflows(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  agentic_analysis JSONB NOT NULL DEFAULT '{}',
  neuropsychiatric_risk_index NUMERIC,
  fairness_audit_results JSONB DEFAULT '{}',
  agent_collaboration_log JSONB DEFAULT '{}',
  pytorch_model_diagnostics JSONB DEFAULT '{}',
  edge_deployment_metadata JSONB DEFAULT '{}',
  multi_agent_consensus JSONB DEFAULT '{}',
  adaptive_calibration_log JSONB DEFAULT '{}',
  overall_confidence NUMERIC,
  requires_human_review BOOLEAN DEFAULT false,
  escalation_recommendations JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies
ALTER TABLE public.agentic_cognitive_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agentic_cognitive_workflow_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agentic_cognitive_results ENABLE ROW LEVEL SECURITY;

-- Workflows policies
CREATE POLICY "Users can create their own agentic cognitive workflows" 
ON public.agentic_cognitive_workflows 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own agentic cognitive workflows" 
ON public.agentic_cognitive_workflows 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own agentic cognitive workflows" 
ON public.agentic_cognitive_workflows 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Workflow steps policies
CREATE POLICY "System can manage workflow steps" 
ON public.agentic_cognitive_workflow_steps 
FOR ALL 
USING (true) 
WITH CHECK (true);

CREATE POLICY "Users can view workflow steps for their workflows" 
ON public.agentic_cognitive_workflow_steps 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.agentic_cognitive_workflows 
  WHERE id = agentic_cognitive_workflow_steps.workflow_id 
  AND user_id = auth.uid()
));

-- Results policies
CREATE POLICY "Users can view their agentic cognitive results" 
ON public.agentic_cognitive_results 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "System can create agentic cognitive results" 
ON public.agentic_cognitive_results 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "System can update agentic cognitive results" 
ON public.agentic_cognitive_results 
FOR UPDATE 
USING (true);

-- Add update triggers
CREATE OR REPLACE FUNCTION public.update_agentic_cognitive_workflows_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_agentic_cognitive_workflows_updated_at
  BEFORE UPDATE ON public.agentic_cognitive_workflows
  FOR EACH ROW
  EXECUTE FUNCTION public.update_agentic_cognitive_workflows_updated_at();

CREATE OR REPLACE FUNCTION public.update_agentic_cognitive_workflow_steps_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_agentic_cognitive_workflow_steps_updated_at
  BEFORE UPDATE ON public.agentic_cognitive_workflow_steps
  FOR EACH ROW
  EXECUTE FUNCTION public.update_agentic_cognitive_workflow_steps_updated_at();

CREATE OR REPLACE FUNCTION public.update_agentic_cognitive_results_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_agentic_cognitive_results_updated_at
  BEFORE UPDATE ON public.agentic_cognitive_results
  FOR EACH ROW
  EXECUTE FUNCTION public.update_agentic_cognitive_results_updated_at();
