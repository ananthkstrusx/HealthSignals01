
-- Create table for agentic symptom workflows
CREATE TABLE public.agentic_symptom_workflows (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  workflow_name TEXT NOT NULL DEFAULT 'Agentic Symptom Analysis',
  workflow_status TEXT NOT NULL DEFAULT 'pending' CHECK (workflow_status IN ('pending', 'running', 'completed', 'failed')),
  workflow_metadata JSONB NOT NULL DEFAULT '{}',
  input_symptoms JSONB NOT NULL DEFAULT '{}',
  langgraph_config JSONB NOT NULL DEFAULT '{}',
  ag2_settings JSONB NOT NULL DEFAULT '{}',
  pytorch_config JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for agentic symptom results
CREATE TABLE public.agentic_symptom_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  workflow_id UUID REFERENCES public.agentic_symptom_workflows(id) ON DELETE CASCADE,
  agentic_analysis JSONB NOT NULL DEFAULT '{}',
  langgraph_flow_results JSONB NOT NULL DEFAULT '{}',
  ag2_reasoning_chain JSONB NOT NULL DEFAULT '{}',
  pytorch_fusion_output JSONB NOT NULL DEFAULT '{}',
  logitorch_diagnostics JSONB NOT NULL DEFAULT '{}',
  captum_attributions JSONB NOT NULL DEFAULT '{}',
  overall_confidence NUMERIC CHECK (overall_confidence >= 0 AND overall_confidence <= 1),
  requires_human_review BOOLEAN DEFAULT false,
  escalation_recommendations JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add Row Level Security (RLS)
ALTER TABLE public.agentic_symptom_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agentic_symptom_results ENABLE ROW LEVEL SECURITY;

-- Create policies for agentic_symptom_workflows
CREATE POLICY "Users can view their own symptom workflows" 
  ON public.agentic_symptom_workflows 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own symptom workflows" 
  ON public.agentic_symptom_workflows 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own symptom workflows" 
  ON public.agentic_symptom_workflows 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Create policies for agentic_symptom_results
CREATE POLICY "Users can view their own symptom results" 
  ON public.agentic_symptom_results 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own symptom results" 
  ON public.agentic_symptom_results 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own symptom results" 
  ON public.agentic_symptom_results 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Add indexes for better performance
CREATE INDEX idx_agentic_symptom_workflows_user_id ON public.agentic_symptom_workflows(user_id);
CREATE INDEX idx_agentic_symptom_workflows_status ON public.agentic_symptom_workflows(workflow_status);
CREATE INDEX idx_agentic_symptom_results_user_id ON public.agentic_symptom_results(user_id);
CREATE INDEX idx_agentic_symptom_results_workflow_id ON public.agentic_symptom_results(workflow_id);

-- Add trigger for updated_at timestamp
CREATE TRIGGER update_agentic_symptom_workflows_updated_at
  BEFORE UPDATE ON public.agentic_symptom_workflows
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_agentic_symptom_results_updated_at
  BEFORE UPDATE ON public.agentic_symptom_results
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
