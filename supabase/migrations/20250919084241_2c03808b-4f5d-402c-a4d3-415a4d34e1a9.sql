-- Create ML Biomarker Optimization Tables for 95% Specificity/Sensitivity

-- Main optimization sessions table
CREATE TABLE public.ml_biomarker_optimization_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  optimization_configs JSONB NOT NULL,
  target_specificity NUMERIC DEFAULT 95.0,
  target_sensitivity NUMERIC DEFAULT 95.0,
  status TEXT NOT NULL DEFAULT 'initializing' CHECK (status IN ('initializing', 'training', 'completed', 'failed')),
  optimization_results JSONB,
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Individual biomarker optimization results
CREATE TABLE public.ml_biomarker_optimization_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.ml_biomarker_optimization_sessions(id) ON DELETE CASCADE,
  biomarker TEXT NOT NULL,
  optimization_config JSONB NOT NULL,
  optimization_result JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Detailed training metrics for monitoring
CREATE TABLE public.ml_training_metrics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.ml_biomarker_optimization_sessions(id) ON DELETE CASCADE,
  biomarker TEXT NOT NULL,
  epoch INTEGER NOT NULL,
  loss NUMERIC NOT NULL,
  specificity NUMERIC NOT NULL,
  sensitivity NUMERIC NOT NULL,
  precision NUMERIC NOT NULL,
  recall NUMERIC NOT NULL,
  f1_score NUMERIC NOT NULL,
  auc NUMERIC NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Optimized model weights for production use
CREATE TABLE public.ml_model_weights (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  biomarker TEXT NOT NULL,
  model_weights JSONB NOT NULL,
  specificity NUMERIC NOT NULL,
  sensitivity NUMERIC NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(biomarker, is_active) -- Only one active model per biomarker
);

-- Enable Row Level Security
ALTER TABLE public.ml_biomarker_optimization_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ml_biomarker_optimization_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ml_training_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ml_model_weights ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own optimization sessions" 
ON public.ml_biomarker_optimization_sessions 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own optimization sessions" 
ON public.ml_biomarker_optimization_sessions 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own optimization sessions" 
ON public.ml_biomarker_optimization_sessions 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can view their optimization results" 
ON public.ml_biomarker_optimization_results 
FOR SELECT 
USING (auth.uid() = (SELECT user_id FROM public.ml_biomarker_optimization_sessions WHERE id = session_id));

CREATE POLICY "Users can create optimization results" 
ON public.ml_biomarker_optimization_results 
FOR INSERT 
WITH CHECK (auth.uid() = (SELECT user_id FROM public.ml_biomarker_optimization_sessions WHERE id = session_id));

CREATE POLICY "Users can view their training metrics" 
ON public.ml_training_metrics 
FOR SELECT 
USING (auth.uid() = (SELECT user_id FROM public.ml_biomarker_optimization_sessions WHERE id = session_id));

CREATE POLICY "Users can create training metrics" 
ON public.ml_training_metrics 
FOR INSERT 
WITH CHECK (auth.uid() = (SELECT user_id FROM public.ml_biomarker_optimization_sessions WHERE id = session_id));

CREATE POLICY "All users can view active model weights" 
ON public.ml_model_weights 
FOR SELECT 
USING (is_active = true);

CREATE POLICY "Admins can manage model weights" 
ON public.ml_model_weights 
FOR ALL 
USING (public.is_admin_or_super_user());

-- Create indexes for performance
CREATE INDEX idx_ml_optimization_sessions_user_id ON public.ml_biomarker_optimization_sessions(user_id);
CREATE INDEX idx_ml_optimization_sessions_status ON public.ml_biomarker_optimization_sessions(status);
CREATE INDEX idx_ml_optimization_results_session_id ON public.ml_biomarker_optimization_results(session_id);
CREATE INDEX idx_ml_optimization_results_biomarker ON public.ml_biomarker_optimization_results(biomarker);
CREATE INDEX idx_ml_training_metrics_session_id ON public.ml_training_metrics(session_id);
CREATE INDEX idx_ml_training_metrics_biomarker ON public.ml_training_metrics(biomarker);
CREATE INDEX idx_ml_model_weights_biomarker ON public.ml_model_weights(biomarker);
CREATE INDEX idx_ml_model_weights_active ON public.ml_model_weights(is_active);

-- Create triggers for updated_at columns
CREATE TRIGGER update_ml_optimization_sessions_updated_at
BEFORE UPDATE ON public.ml_biomarker_optimization_sessions
FOR EACH ROW
EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_ml_optimization_results_updated_at
BEFORE UPDATE ON public.ml_biomarker_optimization_results
FOR EACH ROW
EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_ml_model_weights_updated_at
BEFORE UPDATE ON public.ml_model_weights
FOR EACH ROW
EXECUTE FUNCTION public.update_modified_column();