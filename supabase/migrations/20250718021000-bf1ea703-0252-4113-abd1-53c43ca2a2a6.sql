
-- Create table for ML fine-tuning sessions
CREATE TABLE IF NOT EXISTS public.ml_finetuning_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  session_name TEXT NOT NULL,
  model_type TEXT NOT NULL CHECK (model_type IN ('vitals', 'biomarkers', 'risk_scores', 'combined')),
  training_status TEXT NOT NULL DEFAULT 'initializing' CHECK (training_status IN ('initializing', 'training', 'validating', 'completed', 'failed', 'paused')),
  current_epoch INTEGER DEFAULT 0,
  total_epochs INTEGER DEFAULT 100,
  training_loss NUMERIC,
  validation_loss NUMERIC,
  accuracy NUMERIC,
  learning_rate NUMERIC DEFAULT 0.001,
  batch_size INTEGER DEFAULT 32,
  training_config JSONB NOT NULL DEFAULT '{}',
  metrics_history JSONB NOT NULL DEFAULT '[]',
  model_artifacts JSONB NOT NULL DEFAULT '{}',
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  error_details TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for real-time training metrics
CREATE TABLE IF NOT EXISTS public.ml_training_metrics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.ml_finetuning_sessions(id) ON DELETE CASCADE,
  epoch INTEGER NOT NULL,
  batch_number INTEGER,
  training_loss NUMERIC,
  validation_loss NUMERIC,
  accuracy NUMERIC,
  precision_score NUMERIC,
  recall_score NUMERIC,
  f1_score NUMERIC,
  learning_rate NUMERIC,
  gradient_norm NUMERIC,
  model_parameters JSONB DEFAULT '{}',
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.ml_finetuning_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ml_training_metrics ENABLE ROW LEVEL SECURITY;

-- Create policies for ML fine-tuning sessions
CREATE POLICY "Users can view their own ML sessions" 
  ON public.ml_finetuning_sessions 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own ML sessions" 
  ON public.ml_finetuning_sessions 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ML sessions" 
  ON public.ml_finetuning_sessions 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Create policies for training metrics
CREATE POLICY "Users can view metrics for their sessions" 
  ON public.ml_training_metrics 
  FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM public.ml_finetuning_sessions 
    WHERE id = ml_training_metrics.session_id 
    AND user_id = auth.uid()
  ));

CREATE POLICY "System can insert training metrics" 
  ON public.ml_training_metrics 
  FOR INSERT 
  WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_ml_finetuning_sessions_user_id ON public.ml_finetuning_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_ml_finetuning_sessions_status ON public.ml_finetuning_sessions(training_status);
CREATE INDEX IF NOT EXISTS idx_ml_training_metrics_session_id ON public.ml_training_metrics(session_id);
CREATE INDEX IF NOT EXISTS idx_ml_training_metrics_epoch ON public.ml_training_metrics(epoch);

-- Add trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_ml_finetuning_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ml_finetuning_sessions_updated_at
  BEFORE UPDATE ON public.ml_finetuning_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_ml_finetuning_sessions_updated_at();

-- Enable realtime for live updates
ALTER TABLE public.ml_finetuning_sessions REPLICA IDENTITY FULL;
ALTER TABLE public.ml_training_metrics REPLICA IDENTITY FULL;

-- Add tables to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.ml_finetuning_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ml_training_metrics;
