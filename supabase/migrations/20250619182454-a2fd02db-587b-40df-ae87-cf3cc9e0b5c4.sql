
-- Add PyTorch enhancement fields to ai_ecg_analyses table
ALTER TABLE public.ai_ecg_analyses ADD COLUMN IF NOT EXISTS pytorch_enhanced BOOLEAN DEFAULT false;
ALTER TABLE public.ai_ecg_analyses ADD COLUMN IF NOT EXISTS feature_importance JSONB DEFAULT '{}';
ALTER TABLE public.ai_ecg_analyses ADD COLUMN IF NOT EXISTS neural_correlates JSONB DEFAULT '{}';
ALTER TABLE public.ai_ecg_analyses ADD COLUMN IF NOT EXISTS advanced_cardiac_metrics JSONB DEFAULT '{}';
ALTER TABLE public.ai_ecg_analyses ADD COLUMN IF NOT EXISTS signal_processing_results JSONB DEFAULT '{}';
ALTER TABLE public.ai_ecg_analyses ADD COLUMN IF NOT EXISTS ml_model_version TEXT;

-- Add index for PyTorch enhanced analyses
CREATE INDEX IF NOT EXISTS idx_ai_ecg_analyses_pytorch_enhanced ON public.ai_ecg_analyses(pytorch_enhanced);
CREATE INDEX IF NOT EXISTS idx_ai_ecg_analyses_ml_model_version ON public.ai_ecg_analyses(ml_model_version);

-- Create table for PyTorch model metadata
CREATE TABLE IF NOT EXISTS public.pytorch_ecg_models (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  model_name TEXT NOT NULL,
  model_version TEXT NOT NULL,
  model_type TEXT NOT NULL, -- 'transfer_learning', 'multimodal_fusion', 'transformer', 'bayesian'
  architecture TEXT NOT NULL, -- 'CNN-LSTM', 'Transformer', 'TSMixer', etc.
  training_dataset TEXT NOT NULL, -- 'MIT-BIH', 'PhysioNet', etc.
  performance_metrics JSONB DEFAULT '{}',
  model_config JSONB DEFAULT '{}',
  deployment_ready BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies for PyTorch models table
ALTER TABLE public.pytorch_ecg_models ENABLE ROW LEVEL SECURITY;

-- Create policy for viewing PyTorch models (public read for all authenticated users)
CREATE POLICY "Authenticated users can view PyTorch ECG models" 
  ON public.pytorch_ecg_models 
  FOR SELECT 
  USING (auth.role() = 'authenticated');

-- Create policy for managing PyTorch models (admin only)
CREATE POLICY "Admins can manage PyTorch ECG models" 
  ON public.pytorch_ecg_models 
  FOR ALL 
  USING (auth.uid() IN (
    SELECT id FROM public.profiles WHERE role = 'super_user'
  ));

-- Add trigger for updated_at
CREATE TRIGGER update_pytorch_ecg_models_updated_at
  BEFORE UPDATE ON public.pytorch_ecg_models
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
