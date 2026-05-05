-- Create LLM training jobs table
CREATE TABLE public.llm_training_jobs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  model_type TEXT NOT NULL CHECK (model_type IN ('dnabert', 'hynena_dna', 'biobert', 'biogpt', 'llama2', 'mistral', 'falcon')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'cancelled')),
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  training_config JSONB NOT NULL DEFAULT '{}',
  fairness_config JSONB NOT NULL DEFAULT '{}',
  fairness_scores JSONB,
  model_artifacts JSONB,
  training_logs TEXT,
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create LLM subgroup adapters table
CREATE TABLE public.llm_subgroup_adapters (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  training_job_id UUID REFERENCES public.llm_training_jobs(id) ON DELETE CASCADE,
  adapter_name TEXT NOT NULL,
  demographic_group TEXT NOT NULL CHECK (demographic_group IN ('ethnicity', 'region', 'gender', 'age_group', 'mixed')),
  ethnicity TEXT,
  region TEXT,
  gender TEXT CHECK (gender IN ('M', 'F', 'Other')),
  age_group TEXT,
  adapter_weights JSONB,
  performance_metrics JSONB NOT NULL DEFAULT '{}',
  validation_results JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create LLM training datasets table
CREATE TABLE public.llm_training_datasets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  dataset_name TEXT NOT NULL,
  dataset_type TEXT NOT NULL CHECK (dataset_type IN ('genomic', 'biomarker', 'clinical', 'multimodal')),
  data_format TEXT NOT NULL CHECK (data_format IN ('vcf', 'plink', 'json', 'tsv', 'fasta')),
  file_path TEXT NOT NULL,
  sample_count INTEGER,
  demographic_distribution JSONB,
  preprocessing_config JSONB,
  quality_metrics JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create LLM model registry table
CREATE TABLE public.llm_model_registry (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  training_job_id UUID REFERENCES public.llm_training_jobs(id) ON DELETE SET NULL,
  model_name TEXT NOT NULL,
  model_version TEXT NOT NULL,
  base_model TEXT NOT NULL,
  model_type TEXT NOT NULL,
  model_path TEXT NOT NULL,
  model_size_mb INTEGER,
  checksum TEXT NOT NULL,
  fairness_validated BOOLEAN NOT NULL DEFAULT false,
  fairness_report JSONB,
  model_card TEXT,
  deployment_status TEXT DEFAULT 'registered' CHECK (deployment_status IN ('registered', 'staging', 'production', 'deprecated')),
  performance_benchmarks JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(model_name, model_version)
);

-- Enable Row Level Security
ALTER TABLE public.llm_training_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.llm_subgroup_adapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.llm_training_datasets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.llm_model_registry ENABLE ROW LEVEL SECURITY;

-- Create RLS policies - restrict to authorized emails only
CREATE POLICY "llm_training_jobs_access" ON public.llm_training_jobs
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM auth.users 
    WHERE auth.users.id = auth.uid() 
    AND auth.users.email IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai')
  )
);

CREATE POLICY "llm_subgroup_adapters_access" ON public.llm_subgroup_adapters
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM auth.users 
    WHERE auth.users.id = auth.uid() 
    AND auth.users.email IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai')
  )
);

CREATE POLICY "llm_training_datasets_access" ON public.llm_training_datasets
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM auth.users 
    WHERE auth.users.id = auth.uid() 
    AND auth.users.email IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai')
  )
);

CREATE POLICY "llm_model_registry_access" ON public.llm_model_registry
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM auth.users 
    WHERE auth.users.id = auth.uid() 
    AND auth.users.email IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai')
  )
);

-- Create update triggers
CREATE OR REPLACE FUNCTION public.update_llm_training_jobs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = 'public', 'auth';

CREATE OR REPLACE FUNCTION public.update_llm_subgroup_adapters_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = 'public', 'auth';

CREATE OR REPLACE FUNCTION public.update_llm_training_datasets_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = 'public', 'auth';

CREATE OR REPLACE FUNCTION public.update_llm_model_registry_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = 'public', 'auth';

-- Create triggers
CREATE TRIGGER update_llm_training_jobs_updated_at
  BEFORE UPDATE ON public.llm_training_jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_llm_training_jobs_updated_at();

CREATE TRIGGER update_llm_subgroup_adapters_updated_at
  BEFORE UPDATE ON public.llm_subgroup_adapters
  FOR EACH ROW
  EXECUTE FUNCTION public.update_llm_subgroup_adapters_updated_at();

CREATE TRIGGER update_llm_training_datasets_updated_at
  BEFORE UPDATE ON public.llm_training_datasets
  FOR EACH ROW
  EXECUTE FUNCTION public.update_llm_training_datasets_updated_at();

CREATE TRIGGER update_llm_model_registry_updated_at
  BEFORE UPDATE ON public.llm_model_registry
  FOR EACH ROW
  EXECUTE FUNCTION public.update_llm_model_registry_updated_at();

-- Create indexes for performance
CREATE INDEX idx_llm_training_jobs_user_id ON public.llm_training_jobs(user_id);
CREATE INDEX idx_llm_training_jobs_status ON public.llm_training_jobs(status);
CREATE INDEX idx_llm_subgroup_adapters_user_id ON public.llm_subgroup_adapters(user_id);
CREATE INDEX idx_llm_subgroup_adapters_training_job_id ON public.llm_subgroup_adapters(training_job_id);
CREATE INDEX idx_llm_training_datasets_user_id ON public.llm_training_datasets(user_id);
CREATE INDEX idx_llm_model_registry_user_id ON public.llm_model_registry(user_id);