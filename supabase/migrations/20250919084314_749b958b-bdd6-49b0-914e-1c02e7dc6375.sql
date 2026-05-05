-- Create ML Biomarker Optimization Tables (avoiding existing ml_training_metrics)

-- Main optimization sessions table
CREATE TABLE IF NOT EXISTS public.ml_biomarker_optimization_sessions (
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
CREATE TABLE IF NOT EXISTS public.ml_biomarker_optimization_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.ml_biomarker_optimization_sessions(id) ON DELETE CASCADE,
  biomarker TEXT NOT NULL,
  optimization_config JSONB NOT NULL,
  optimization_result JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Optimized model weights for production use
CREATE TABLE IF NOT EXISTS public.ml_model_weights (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  biomarker TEXT NOT NULL,
  model_weights JSONB NOT NULL,
  specificity NUMERIC NOT NULL,
  sensitivity NUMERIC NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add unique constraint if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ml_model_weights_biomarker_is_active_key') THEN
    ALTER TABLE public.ml_model_weights ADD CONSTRAINT ml_model_weights_biomarker_is_active_key UNIQUE(biomarker, is_active);
  END IF;
END $$;

-- Enable Row Level Security
ALTER TABLE public.ml_biomarker_optimization_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ml_biomarker_optimization_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ml_model_weights ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY IF NOT EXISTS "Users can view their own optimization sessions" 
ON public.ml_biomarker_optimization_sessions 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can create their own optimization sessions" 
ON public.ml_biomarker_optimization_sessions 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can update their own optimization sessions" 
ON public.ml_biomarker_optimization_sessions 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can view their optimization results" 
ON public.ml_biomarker_optimization_results 
FOR SELECT 
USING (auth.uid() = (SELECT user_id FROM public.ml_biomarker_optimization_sessions WHERE id = session_id));

CREATE POLICY IF NOT EXISTS "Users can create optimization results" 
ON public.ml_biomarker_optimization_results 
FOR INSERT 
WITH CHECK (auth.uid() = (SELECT user_id FROM public.ml_biomarker_optimization_sessions WHERE id = session_id));

CREATE POLICY IF NOT EXISTS "All users can view active model weights" 
ON public.ml_model_weights 
FOR SELECT 
USING (is_active = true);

CREATE POLICY IF NOT EXISTS "Admins can manage model weights" 
ON public.ml_model_weights 
FOR ALL 
USING (public.is_admin_or_super_user());