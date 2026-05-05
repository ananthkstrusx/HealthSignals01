
-- Create table for agentic dermatology workflows
CREATE TABLE public.agentic_dermatology_workflows (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  workflow_name TEXT NOT NULL DEFAULT 'Agentic Dermatology Analysis',
  workflow_status TEXT NOT NULL DEFAULT 'pending' CHECK (workflow_status IN ('pending', 'running', 'completed', 'failed')),
  workflow_metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for agentic dermatology results
CREATE TABLE public.agentic_dermatology_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  workflow_id UUID REFERENCES public.agentic_dermatology_workflows(id) ON DELETE CASCADE,
  agentic_analysis JSONB NOT NULL DEFAULT '{}',
  overall_confidence NUMERIC CHECK (overall_confidence >= 0 AND overall_confidence <= 1),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add Row Level Security (RLS)
ALTER TABLE public.agentic_dermatology_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agentic_dermatology_results ENABLE ROW LEVEL SECURITY;

-- Create policies for agentic_dermatology_workflows
CREATE POLICY "Users can view their own workflows" 
  ON public.agentic_dermatology_workflows 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own workflows" 
  ON public.agentic_dermatology_workflows 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own workflows" 
  ON public.agentic_dermatology_workflows 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Create policies for agentic_dermatology_results
CREATE POLICY "Users can view their own results" 
  ON public.agentic_dermatology_results 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own results" 
  ON public.agentic_dermatology_results 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own results" 
  ON public.agentic_dermatology_results 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Add indexes for better performance
CREATE INDEX idx_agentic_dermatology_workflows_user_id ON public.agentic_dermatology_workflows(user_id);
CREATE INDEX idx_agentic_dermatology_workflows_status ON public.agentic_dermatology_workflows(workflow_status);
CREATE INDEX idx_agentic_dermatology_results_user_id ON public.agentic_dermatology_results(user_id);
CREATE INDEX idx_agentic_dermatology_results_workflow_id ON public.agentic_dermatology_results(workflow_id);

-- Add trigger for updated_at timestamp
CREATE TRIGGER update_agentic_dermatology_workflows_updated_at
  BEFORE UPDATE ON public.agentic_dermatology_workflows
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_agentic_dermatology_results_updated_at
  BEFORE UPDATE ON public.agentic_dermatology_results
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
