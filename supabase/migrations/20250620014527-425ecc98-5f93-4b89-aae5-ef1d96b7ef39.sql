
-- Add PyTorch-enhanced fields to ai_dermatology_analyses table
ALTER TABLE public.ai_dermatology_analyses ADD COLUMN IF NOT EXISTS pytorch_enhanced BOOLEAN DEFAULT false;
ALTER TABLE public.ai_dermatology_analyses ADD COLUMN IF NOT EXISTS feature_importance JSONB DEFAULT '{}';
ALTER TABLE public.ai_dermatology_analyses ADD COLUMN IF NOT EXISTS neural_correlates JSONB DEFAULT '{}';
ALTER TABLE public.ai_dermatology_analyses ADD COLUMN IF NOT EXISTS advanced_dermatology_metrics JSONB DEFAULT '{}';
ALTER TABLE public.ai_dermatology_analyses ADD COLUMN IF NOT EXISTS image_processing_results JSONB DEFAULT '{}';
ALTER TABLE public.ai_dermatology_analyses ADD COLUMN IF NOT EXISTS ml_model_version TEXT;

-- Add indexes for PyTorch enhanced analyses
CREATE INDEX IF NOT EXISTS idx_ai_dermatology_analyses_pytorch_enhanced ON public.ai_dermatology_analyses(pytorch_enhanced);
CREATE INDEX IF NOT EXISTS idx_ai_dermatology_analyses_ml_model_version ON public.ai_dermatology_analyses(ml_model_version);

-- Create table for PyTorch dermatology model metadata
CREATE TABLE IF NOT EXISTS public.pytorch_dermatology_models (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  model_name TEXT NOT NULL,
  model_version TEXT NOT NULL,
  model_type TEXT NOT NULL, -- 'cnn', 'vision_transformer', 'multimodal', 'ensemble'
  architecture TEXT NOT NULL, -- 'ResNet50', 'EfficientNet', 'Vision Transformer', etc.
  training_dataset TEXT NOT NULL, -- 'ISIC', 'HAM10000', 'DermNet', etc.
  performance_metrics JSONB DEFAULT '{}',
  loss_function_config JSONB DEFAULT '{}', -- Store L_total, L_cls, L_severity configurations
  model_config JSONB DEFAULT '{}',
  deployment_ready BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies for PyTorch dermatology models table
ALTER TABLE public.pytorch_dermatology_models ENABLE ROW LEVEL SECURITY;

-- Create policy for viewing PyTorch dermatology models (public read for all authenticated users)
CREATE POLICY "Authenticated users can view PyTorch dermatology models" 
  ON public.pytorch_dermatology_models 
  FOR SELECT 
  USING (auth.role() = 'authenticated');

-- Create policy for managing PyTorch dermatology models (admin only)
CREATE POLICY "Admins can manage PyTorch dermatology models" 
  ON public.pytorch_dermatology_models 
  FOR ALL 
  USING (auth.uid() IN (
    SELECT id FROM public.profiles WHERE role = 'super_user'
  ));

-- Add trigger for updated_at
CREATE TRIGGER update_pytorch_dermatology_models_updated_at
  BEFORE UPDATE ON public.pytorch_dermatology_models
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
