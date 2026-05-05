
-- Create table for orchestration sessions
CREATE TABLE public.orchestration_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_name TEXT NOT NULL DEFAULT 'AI Orchestration Session',
  session_type TEXT NOT NULL DEFAULT 'general',
  workflow_config JSONB NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  results JSONB DEFAULT '{}',
  error_details TEXT,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies
ALTER TABLE public.orchestration_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create their own orchestration sessions" 
  ON public.orchestration_sessions 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own orchestration sessions" 
  ON public.orchestration_sessions 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own orchestration sessions" 
  ON public.orchestration_sessions 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Add indexes for better performance
CREATE INDEX idx_orchestration_sessions_user_id ON public.orchestration_sessions(user_id);
CREATE INDEX idx_orchestration_sessions_status ON public.orchestration_sessions(status);
CREATE INDEX idx_orchestration_sessions_session_type ON public.orchestration_sessions(session_type);
CREATE INDEX idx_orchestration_sessions_created_at ON public.orchestration_sessions(created_at DESC);

-- Add update trigger
CREATE TRIGGER update_orchestration_sessions_updated_at
  BEFORE UPDATE ON public.orchestration_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
