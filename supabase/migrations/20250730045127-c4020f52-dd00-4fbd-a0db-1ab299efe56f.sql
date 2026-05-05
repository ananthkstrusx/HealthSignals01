
-- Create table for neuropsych LLM tuning sessions
CREATE TABLE public.neuropsych_llm_tuning_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  session_name TEXT NOT NULL,
  model_type TEXT NOT NULL CHECK (model_type IN ('medalpaca', 'phi4', 'gemma', 'medflamingo', 'orchestration')),
  tuning_config JSONB NOT NULL DEFAULT '{}',
  training_status TEXT NOT NULL DEFAULT 'pending' CHECK (training_status IN ('pending', 'training', 'completed', 'failed')),
  training_progress INTEGER NOT NULL DEFAULT 0,
  current_epoch INTEGER NOT NULL DEFAULT 0,
  total_epochs INTEGER NOT NULL DEFAULT 10,
  training_loss NUMERIC,
  validation_loss NUMERIC,
  accuracy NUMERIC,
  learning_rate NUMERIC NOT NULL DEFAULT 0.0001,
  batch_size INTEGER NOT NULL DEFAULT 8,
  temperature NUMERIC NOT NULL DEFAULT 0.7,
  max_tokens INTEGER NOT NULL DEFAULT 2048,
  top_p NUMERIC NOT NULL DEFAULT 0.9,
  system_prompt TEXT NOT NULL DEFAULT '',
  custom_parameters JSONB NOT NULL DEFAULT '{}',
  fine_tuning_data JSONB NOT NULL DEFAULT '{}',
  model_artifacts JSONB NOT NULL DEFAULT '{}',
  performance_metrics JSONB NOT NULL DEFAULT '{}',
  orchestration_config JSONB NOT NULL DEFAULT '{}',
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies
ALTER TABLE public.neuropsych_llm_tuning_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own tuning sessions" 
  ON public.neuropsych_llm_tuning_sessions 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own tuning sessions" 
  ON public.neuropsych_llm_tuning_sessions 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own tuning sessions" 
  ON public.neuropsych_llm_tuning_sessions 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own tuning sessions" 
  ON public.neuropsych_llm_tuning_sessions 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_neuropsych_llm_tuning_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_neuropsych_llm_tuning_sessions_updated_at
  BEFORE UPDATE ON public.neuropsych_llm_tuning_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_neuropsych_llm_tuning_sessions_updated_at();

-- Create table for training metrics history
CREATE TABLE public.neuropsych_llm_training_metrics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.neuropsych_llm_tuning_sessions(id) ON DELETE CASCADE,
  epoch INTEGER NOT NULL,
  training_loss NUMERIC NOT NULL,
  validation_loss NUMERIC NOT NULL,
  accuracy NUMERIC NOT NULL,
  learning_rate NUMERIC NOT NULL,
  gradient_norm NUMERIC,
  perplexity NUMERIC,
  bleu_score NUMERIC,
  rouge_score JSONB DEFAULT '{}',
  model_specific_metrics JSONB NOT NULL DEFAULT '{}',
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies for training metrics
ALTER TABLE public.neuropsych_llm_training_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view metrics for their sessions" 
  ON public.neuropsych_llm_training_metrics 
  FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM public.neuropsych_llm_tuning_sessions 
    WHERE id = session_id AND user_id = auth.uid()
  ));

CREATE POLICY "System can insert training metrics" 
  ON public.neuropsych_llm_training_metrics 
  FOR INSERT 
  WITH CHECK (true);
