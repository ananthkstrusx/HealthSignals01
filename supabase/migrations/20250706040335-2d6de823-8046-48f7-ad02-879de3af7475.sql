
-- Create table for agentic AI workflow sessions
CREATE TABLE public.agentic_ai_workflows (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  session_name TEXT NOT NULL DEFAULT 'Agentic AI Analysis',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  input_data JSONB NOT NULL DEFAULT '{}',
  workflow_config JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  error_details TEXT
);

-- Create table for individual agent results within workflows
CREATE TABLE public.agentic_agent_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workflow_id UUID NOT NULL REFERENCES public.agentic_ai_workflows(id) ON DELETE CASCADE,
  agent_name TEXT NOT NULL,
  agent_type TEXT NOT NULL CHECK (agent_type IN ('spectral_extractor', 'biomarker_interpreter', 'disease_modeler', 'fairness_validator', 'clinical_proxy')),
  input_data JSONB NOT NULL DEFAULT '{}',
  output_data JSONB NOT NULL DEFAULT '{}',
  processing_metadata JSONB NOT NULL DEFAULT '{}',
  confidence_score NUMERIC,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  execution_time_ms INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for final agentic workflow results
CREATE TABLE public.agentic_workflow_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workflow_id UUID NOT NULL REFERENCES public.agentic_ai_workflows(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  spectral_analysis JSONB NOT NULL DEFAULT '{}',
  biomarker_interpretation JSONB NOT NULL DEFAULT '{}',
  disease_progression_model JSONB NOT NULL DEFAULT '{}',
  fairness_audit JSONB NOT NULL DEFAULT '{}',
  clinical_recommendations JSONB NOT NULL DEFAULT '{}',
  overall_confidence NUMERIC,
  risk_assessment JSONB NOT NULL DEFAULT '{}',
  deployment_config JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies for agentic AI workflows
ALTER TABLE public.agentic_ai_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agentic_agent_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agentic_workflow_results ENABLE ROW LEVEL SECURITY;

-- Policies for agentic_ai_workflows
CREATE POLICY "Users can view their own agentic workflows" 
  ON public.agentic_ai_workflows 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own agentic workflows" 
  ON public.agentic_ai_workflows 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own agentic workflows" 
  ON public.agentic_ai_workflows 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Policies for agentic_agent_results
CREATE POLICY "Users can view their own agent results" 
  ON public.agentic_agent_results 
  FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM public.agentic_ai_workflows 
    WHERE id = workflow_id AND user_id = auth.uid()
  ));

CREATE POLICY "Users can create their own agent results" 
  ON public.agentic_agent_results 
  FOR INSERT 
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.agentic_ai_workflows 
    WHERE id = workflow_id AND user_id = auth.uid()
  ));

CREATE POLICY "Users can update their own agent results" 
  ON public.agentic_agent_results 
  FOR UPDATE 
  USING (EXISTS (
    SELECT 1 FROM public.agentic_ai_workflows 
    WHERE id = workflow_id AND user_id = auth.uid()
  ));

-- Policies for agentic_workflow_results
CREATE POLICY "Users can view their own workflow results" 
  ON public.agentic_workflow_results 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own workflow results" 
  ON public.agentic_workflow_results 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own workflow results" 
  ON public.agentic_workflow_results 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Create trigger function for updating timestamps
CREATE OR REPLACE FUNCTION public.update_agentic_workflow_results_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for timestamp updates
CREATE TRIGGER update_agentic_ai_workflows_updated_at
  BEFORE UPDATE ON public.agentic_ai_workflows
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_agentic_agent_results_updated_at
  BEFORE UPDATE ON public.agentic_agent_results
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_agentic_workflow_results_updated_at
  BEFORE UPDATE ON public.agentic_workflow_results
  FOR EACH ROW EXECUTE FUNCTION public.update_agentic_workflow_results_updated_at();

-- Create indexes for better performance
CREATE INDEX idx_agentic_ai_workflows_user_id ON public.agentic_ai_workflows(user_id);
CREATE INDEX idx_agentic_ai_workflows_status ON public.agentic_ai_workflows(status);
CREATE INDEX idx_agentic_agent_results_workflow_id ON public.agentic_agent_results(workflow_id);
CREATE INDEX idx_agentic_agent_results_agent_type ON public.agentic_agent_results(agent_type);
CREATE INDEX idx_agentic_workflow_results_user_id ON public.agentic_workflow_results(user_id);
CREATE INDEX idx_agentic_workflow_results_workflow_id ON public.agentic_workflow_results(workflow_id);
