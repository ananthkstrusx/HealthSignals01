
-- Create tables for GraceLink AI Finetuning with Phi-4 LLM
CREATE TABLE public.gracelink_phi4_finetuning_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_name TEXT NOT NULL DEFAULT 'GraceLink Phi-4 Fine-tuning',
  training_status TEXT NOT NULL DEFAULT 'pending' CHECK (training_status IN ('pending', 'training', 'completed', 'failed')),
  model_config JSONB NOT NULL DEFAULT '{}',
  training_config JSONB NOT NULL DEFAULT '{}',
  dataset_config JSONB NOT NULL DEFAULT '{}',
  nudging_specialization TEXT NOT NULL DEFAULT 'anticipatory' CHECK (nudging_specialization IN ('anticipatory', 'cultural', 'faith_based', 'kin_engagement', 'multilingual')),
  cultural_context JSONB NOT NULL DEFAULT '{}',
  safety_alignment JSONB NOT NULL DEFAULT '{}',
  current_epoch INTEGER DEFAULT 0,
  total_epochs INTEGER DEFAULT 10,
  training_progress NUMERIC DEFAULT 0,
  training_loss NUMERIC DEFAULT NULL,
  validation_loss NUMERIC DEFAULT NULL,
  reasoning_accuracy NUMERIC DEFAULT NULL,
  interpretability_score NUMERIC DEFAULT NULL,
  safety_score NUMERIC DEFAULT NULL,
  edge_deployment_ready BOOLEAN DEFAULT FALSE,
  model_artifacts JSONB DEFAULT '{}',
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create table for GraceLink training data
CREATE TABLE public.gracelink_phi4_training_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.gracelink_phi4_finetuning_sessions(id) ON DELETE CASCADE,
  data_type TEXT NOT NULL CHECK (data_type IN ('biometric_signals', 'behavioral_patterns', 'cultural_context', 'faith_based_content', 'multilingual_content')),
  signal_data JSONB NOT NULL DEFAULT '{}',
  nudge_examples JSONB NOT NULL DEFAULT '{}',
  reward_patterns JSONB NOT NULL DEFAULT '{}',
  cultural_adaptations JSONB NOT NULL DEFAULT '{}',
  faith_sensitivity JSONB NOT NULL DEFAULT '{}',
  kin_engagement_rules JSONB NOT NULL DEFAULT '{}',
  language_variants JSONB NOT NULL DEFAULT '{}',
  chain_of_thought_examples JSONB NOT NULL DEFAULT '{}',
  summary_blocks JSONB NOT NULL DEFAULT '{}',
  compliance_metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create table for GraceLink inference results
CREATE TABLE public.gracelink_phi4_inference_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.gracelink_phi4_finetuning_sessions(id) ON DELETE CASCADE,
  trigger_signals JSONB NOT NULL DEFAULT '{}',
  generated_nudge JSONB NOT NULL DEFAULT '{}',
  cultural_adaptation JSONB NOT NULL DEFAULT '{}',
  faith_contextualization JSONB NOT NULL DEFAULT '{}',
  kin_engagement_data JSONB NOT NULL DEFAULT '{}',
  multilingual_variants JSONB NOT NULL DEFAULT '{}',
  chain_of_thought_reasoning JSONB NOT NULL DEFAULT '{}',
  summary_blocks JSONB NOT NULL DEFAULT '{}',
  interpretability_data JSONB NOT NULL DEFAULT '{}',
  safety_assessment JSONB NOT NULL DEFAULT '{}',
  compliance_verification JSONB NOT NULL DEFAULT '{}',
  edge_deployment_metadata JSONB NOT NULL DEFAULT '{}',
  confidence_score NUMERIC DEFAULT NULL,
  reasoning_score NUMERIC DEFAULT NULL,
  cultural_sensitivity_score NUMERIC DEFAULT NULL,
  safety_alignment_score NUMERIC DEFAULT NULL,
  user_response TEXT CHECK (user_response IN ('accepted', 'ignored', 'deferred', 'customized')),
  feedback_data JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create table for GraceLink agent configurations
CREATE TABLE public.gracelink_phi4_agent_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agent_name TEXT NOT NULL,
  agent_type TEXT NOT NULL CHECK (agent_type IN ('anticipatory_nudger', 'cultural_adapter', 'faith_counselor', 'kin_coordinator', 'multilingual_composer')),
  phi4_model_config JSONB NOT NULL DEFAULT '{}',
  reasoning_parameters JSONB NOT NULL DEFAULT '{}',
  cultural_settings JSONB NOT NULL DEFAULT '{}',
  faith_alignment JSONB NOT NULL DEFAULT '{}',
  language_preferences JSONB NOT NULL DEFAULT '{}',
  safety_constraints JSONB NOT NULL DEFAULT '{}',
  edge_deployment_config JSONB NOT NULL DEFAULT '{}',
  prompt_templates JSONB NOT NULL DEFAULT '{}',
  response_patterns JSONB NOT NULL DEFAULT '{}',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.gracelink_phi4_finetuning_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gracelink_phi4_training_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gracelink_phi4_inference_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gracelink_phi4_agent_configs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for restricted access
CREATE POLICY "Restricted access to GraceLink finetuning sessions" ON public.gracelink_phi4_finetuning_sessions
  FOR ALL USING (
    auth.uid() = user_id AND (
      auth.jwt() ->> 'email' = 'asubramanian@trustr.ai' OR
      auth.jwt() ->> 'email' = 'asubramanian@forecura.ai'
    )
  )
  WITH CHECK (
    auth.uid() = user_id AND (
      auth.jwt() ->> 'email' = 'asubramanian@trustr.ai' OR
      auth.jwt() ->> 'email' = 'asubramanian@forecura.ai'
    )
  );

CREATE POLICY "Restricted access to GraceLink training data" ON public.gracelink_phi4_training_data
  FOR ALL USING (
    auth.uid() = user_id AND (
      auth.jwt() ->> 'email' = 'asubramanian@trustr.ai' OR
      auth.jwt() ->> 'email' = 'asubramanian@forecura.ai'
    )
  )
  WITH CHECK (
    auth.uid() = user_id AND (
      auth.jwt() ->> 'email' = 'asubramanian@trustr.ai' OR
      auth.jwt() ->> 'email' = 'asubramanian@forecura.ai'
    )
  );

CREATE POLICY "Restricted access to GraceLink inference results" ON public.gracelink_phi4_inference_results
  FOR ALL USING (
    auth.uid() = user_id AND (
      auth.jwt() ->> 'email' = 'asubramanian@trustr.ai' OR
      auth.jwt() ->> 'email' = 'asubramanian@forecura.ai'
    )
  )
  WITH CHECK (
    auth.uid() = user_id AND (
      auth.jwt() ->> 'email' = 'asubramanian@trustr.ai' OR
      auth.jwt() ->> 'email' = 'asubramanian@forecura.ai'
    )
  );

CREATE POLICY "Restricted access to GraceLink agent configs" ON public.gracelink_phi4_agent_configs
  FOR ALL USING (
    auth.uid() = user_id AND (
      auth.jwt() ->> 'email' = 'asubramanian@trustr.ai' OR
      auth.jwt() ->> 'email' = 'asubramanian@forecura.ai'
    )
  )
  WITH CHECK (
    auth.uid() = user_id AND (
      auth.jwt() ->> 'email' = 'asubramanian@trustr.ai' OR
      auth.jwt() ->> 'email' = 'asubramanian@forecura.ai'
    )
  );

-- Create update triggers
CREATE OR REPLACE FUNCTION update_gracelink_phi4_finetuning_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_gracelink_phi4_finetuning_sessions_updated_at
  BEFORE UPDATE ON public.gracelink_phi4_finetuning_sessions
  FOR EACH ROW EXECUTE FUNCTION update_gracelink_phi4_finetuning_sessions_updated_at();

CREATE OR REPLACE FUNCTION update_gracelink_phi4_training_data_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_gracelink_phi4_training_data_updated_at
  BEFORE UPDATE ON public.gracelink_phi4_training_data
  FOR EACH ROW EXECUTE FUNCTION update_gracelink_phi4_training_data_updated_at();

CREATE OR REPLACE FUNCTION update_gracelink_phi4_inference_results_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_gracelink_phi4_inference_results_updated_at
  BEFORE UPDATE ON public.gracelink_phi4_inference_results
  FOR EACH ROW EXECUTE FUNCTION update_gracelink_phi4_inference_results_updated_at();

CREATE OR REPLACE FUNCTION update_gracelink_phi4_agent_configs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_gracelink_phi4_agent_configs_updated_at
  BEFORE UPDATE ON public.gracelink_phi4_agent_configs
  FOR EACH ROW EXECUTE FUNCTION update_gracelink_phi4_agent_configs_updated_at();
