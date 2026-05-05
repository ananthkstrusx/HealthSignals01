
-- Create table for ECG LLM fine-tuning sessions
CREATE TABLE IF NOT EXISTS public.ecg_llm_finetuning_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  session_name TEXT NOT NULL,
  model_name TEXT NOT NULL DEFAULT 'PULSE-7B',
  model_type TEXT NOT NULL DEFAULT 'multimodal_ecg',
  training_config JSONB NOT NULL DEFAULT '{}',
  dataset_size INTEGER DEFAULT 0,
  total_epochs INTEGER DEFAULT 10,
  current_epoch INTEGER DEFAULT 0,
  training_status TEXT NOT NULL DEFAULT 'pending',
  training_progress NUMERIC DEFAULT 0,
  training_loss NUMERIC,
  validation_loss NUMERIC,
  accuracy NUMERIC,
  learning_rate NUMERIC DEFAULT 0.001,
  batch_size INTEGER DEFAULT 16,
  metrics_history JSONB DEFAULT '[]',
  model_artifacts JSONB DEFAULT '{}',
  deployment_config JSONB DEFAULT '{}',
  error_details TEXT,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for ECG LLM training data
CREATE TABLE IF NOT EXISTS public.ecg_llm_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  session_id UUID REFERENCES public.ecg_llm_finetuning_sessions(id) ON DELETE CASCADE,
  data_type TEXT NOT NULL, -- 'ecg_image', 'ecg_signal', 'clinical_report'
  ecg_data JSONB NOT NULL DEFAULT '{}',
  instruction_text TEXT,
  target_output TEXT,
  metadata JSONB DEFAULT '{}',
  lead_configuration TEXT, -- '12-lead', '1-lead', 'reduced-lead'
  cultural_context TEXT, -- 'tamil', 'hindi', 'english'
  quality_score NUMERIC DEFAULT 1.0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for ECG LLM model evaluations
CREATE TABLE IF NOT EXISTS public.ecg_llm_evaluations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  session_id UUID REFERENCES public.ecg_llm_finetuning_sessions(id) ON DELETE CASCADE,
  model_version TEXT NOT NULL,
  evaluation_type TEXT NOT NULL, -- 'ecgbench', 'mimic_iv', 'ptb_xl'
  evaluation_metrics JSONB NOT NULL DEFAULT '{}',
  benchmark_results JSONB NOT NULL DEFAULT '{}',
  cultural_adaptation_score NUMERIC,
  zero_shot_performance JSONB DEFAULT '{}',
  expert_alignment_score NUMERIC,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies for ECG LLM fine-tuning sessions
ALTER TABLE public.ecg_llm_finetuning_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super users can manage ECG LLM sessions" ON public.ecg_llm_finetuning_sessions
  FOR ALL USING (
    auth.jwt() ->> 'email' IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai')
  )
  WITH CHECK (
    auth.jwt() ->> 'email' IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai')
  );

-- Add RLS policies for ECG LLM training data
ALTER TABLE public.ecg_llm_training_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super users can manage ECG LLM training data" ON public.ecg_llm_training_data
  FOR ALL USING (
    auth.jwt() ->> 'email' IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai')
  )
  WITH CHECK (
    auth.jwt() ->> 'email' IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai')
  );

-- Add RLS policies for ECG LLM evaluations
ALTER TABLE public.ecg_llm_evaluations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super users can manage ECG LLM evaluations" ON public.ecg_llm_evaluations
  FOR ALL USING (
    auth.jwt() ->> 'email' IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai')
  )
  WITH CHECK (
    auth.jwt() ->> 'email' IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai')
  );

-- Add triggers for updated_at
CREATE OR REPLACE FUNCTION update_ecg_llm_finetuning_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_ecg_llm_training_data_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_ecg_llm_evaluations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ecg_llm_finetuning_sessions_updated_at
  BEFORE UPDATE ON public.ecg_llm_finetuning_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_ecg_llm_finetuning_sessions_updated_at();

CREATE TRIGGER update_ecg_llm_training_data_updated_at
  BEFORE UPDATE ON public.ecg_llm_training_data
  FOR EACH ROW
  EXECUTE FUNCTION update_ecg_llm_training_data_updated_at();

CREATE TRIGGER update_ecg_llm_evaluations_updated_at
  BEFORE UPDATE ON public.ecg_llm_evaluations
  FOR EACH ROW
  EXECUTE FUNCTION update_ecg_llm_evaluations_updated_at();
