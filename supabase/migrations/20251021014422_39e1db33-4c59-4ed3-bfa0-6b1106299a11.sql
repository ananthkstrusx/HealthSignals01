-- Create table for LLM configurations
CREATE TABLE IF NOT EXISTS public.neuropsych_llm_configs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  model_type TEXT NOT NULL CHECK (model_type IN ('medalpaca', 'phi4', 'gemma', 'medflamingo')),
  temperature DECIMAL(3,2) DEFAULT 0.7,
  max_tokens INTEGER DEFAULT 1024,
  top_p DECIMAL(3,2) DEFAULT 0.9,
  system_prompt TEXT NOT NULL,
  config_metadata JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, model_type)
);

-- Enable RLS
ALTER TABLE public.neuropsych_llm_configs ENABLE ROW LEVEL SECURITY;

-- Users can view their own configs
CREATE POLICY "Users can view their own LLM configs"
  ON public.neuropsych_llm_configs
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own configs
CREATE POLICY "Users can insert their own LLM configs"
  ON public.neuropsych_llm_configs
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own configs
CREATE POLICY "Users can update their own LLM configs"
  ON public.neuropsych_llm_configs
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can delete their own configs
CREATE POLICY "Users can delete their own LLM configs"
  ON public.neuropsych_llm_configs
  FOR DELETE
  USING (auth.uid() = user_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_neuropsych_llm_configs_updated_at
  BEFORE UPDATE ON public.neuropsych_llm_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();