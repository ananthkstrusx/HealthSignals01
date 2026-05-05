
-- Create table for storing agentic AI agents
CREATE TABLE public.agentic_ai_agents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agent_id TEXT NOT NULL,
  agent_name TEXT NOT NULL,
  agent_role TEXT NOT NULL,
  outcome_description TEXT NOT NULL,
  icon_name TEXT NOT NULL,
  color_class TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'inactive',
  configuration JSONB NOT NULL DEFAULT '{}',
  last_activity_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for storing Synergetics API credentials
CREATE TABLE public.synergetics_api_credentials (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  api_key TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_tested_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for storing agentic agent results
CREATE TABLE public.agentic_agent_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agent_id TEXT NOT NULL,
  agent_name TEXT NOT NULL,
  result_data JSONB NOT NULL DEFAULT '{}',
  confidence NUMERIC,
  status TEXT NOT NULL DEFAULT 'success',
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add Row Level Security (RLS)
ALTER TABLE public.agentic_ai_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.synergetics_api_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agentic_agent_results ENABLE ROW LEVEL SECURITY;

-- Create policies for agentic_ai_agents
CREATE POLICY "Users can view their own agents" 
  ON public.agentic_ai_agents 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own agents" 
  ON public.agentic_ai_agents 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own agents" 
  ON public.agentic_ai_agents 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own agents" 
  ON public.agentic_ai_agents 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Create policies for synergetics_api_credentials
CREATE POLICY "Users can view their own credentials" 
  ON public.synergetics_api_credentials 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own credentials" 
  ON public.synergetics_api_credentials 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own credentials" 
  ON public.synergetics_api_credentials 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own credentials" 
  ON public.synergetics_api_credentials 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Create policies for agentic_agent_results
CREATE POLICY "Users can view their own agent results" 
  ON public.agentic_agent_results 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own agent results" 
  ON public.agentic_agent_results 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own agent results" 
  ON public.agentic_agent_results 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own agent results" 
  ON public.agentic_agent_results 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Add indexes for better performance
CREATE INDEX idx_agentic_ai_agents_user_id ON public.agentic_ai_agents(user_id);
CREATE INDEX idx_synergetics_api_credentials_user_id ON public.synergetics_api_credentials(user_id);
CREATE INDEX idx_agentic_agent_results_user_id ON public.agentic_agent_results(user_id);
CREATE INDEX idx_agentic_agent_results_timestamp ON public.agentic_agent_results(timestamp DESC);

-- Add triggers for updated_at timestamps
CREATE TRIGGER update_agentic_ai_agents_updated_at
  BEFORE UPDATE ON public.agentic_ai_agents
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_synergetics_api_credentials_updated_at
  BEFORE UPDATE ON public.synergetics_api_credentials
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_agentic_agent_results_updated_at
  BEFORE UPDATE ON public.agentic_agent_results
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
