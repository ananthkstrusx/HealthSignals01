
-- Create table for FWPR nudging sessions and results
CREATE TABLE public.fwpr_nudging_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  session_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  multimodal_input JSONB NOT NULL DEFAULT '{}'::jsonb,
  nudge_type TEXT NOT NULL,
  fwpr_weights JSONB NOT NULL DEFAULT '{}'::jsonb,
  nudge_score NUMERIC NOT NULL,
  predicted_success NUMERIC NOT NULL,
  dynamic_motivation NUMERIC NOT NULL,
  dynamic_ability NUMERIC NOT NULL,
  friction_level NUMERIC NOT NULL,
  recommended_modality TEXT NOT NULL,
  optimal_timing NUMERIC NOT NULL,
  confidence NUMERIC NOT NULL,
  reasoning JSONB NOT NULL DEFAULT '[]'::jsonb,
  actual_outcome NUMERIC NULL, -- For feedback learning
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for synthetic training data
CREATE TABLE public.nudging_synthetic_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_demographic JSONB NOT NULL DEFAULT '{}'::jsonb, -- age_group, gender, region, health_conditions
  behavioral_profile JSONB NOT NULL DEFAULT '{}'::jsonb, -- engagement_patterns, compliance_history
  multimodal_signals JSONB NOT NULL DEFAULT '{}'::jsonb, -- rPPG, speech, EEG data
  nudge_scenario JSONB NOT NULL DEFAULT '{}'::jsonb, -- type, timing, context
  ground_truth_outcome NUMERIC NOT NULL, -- 0-1 success rate
  fogg_parameters JSONB NOT NULL DEFAULT '{}'::jsonb, -- motivation, ability, friction
  pytorch_prediction NUMERIC NOT NULL,
  fwpr_score NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for ML model performance tracking
CREATE TABLE public.nudging_model_performance (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  model_version TEXT NOT NULL,
  demographic_segment JSONB NOT NULL DEFAULT '{}'::jsonb,
  performance_metrics JSONB NOT NULL DEFAULT '{}'::jsonb, -- accuracy, precision, recall, f1
  training_data_size INTEGER NOT NULL,
  evaluation_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies
ALTER TABLE public.fwpr_nudging_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nudging_synthetic_training_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nudging_model_performance ENABLE ROW LEVEL SECURITY;

-- FWPR sessions - users can see their own data, admins can see all
CREATE POLICY "Users can view own FWPR sessions" ON public.fwpr_nudging_sessions
  FOR SELECT USING (auth.uid() = user_id OR is_admin_user());

CREATE POLICY "Users can insert own FWPR sessions" ON public.fwpr_nudging_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own FWPR sessions" ON public.fwpr_nudging_sessions
  FOR UPDATE USING (auth.uid() = user_id OR is_admin_user());

-- Synthetic training data - only admins can access
CREATE POLICY "Only admins can view synthetic training data" ON public.nudging_synthetic_training_data
  FOR ALL USING (is_admin_user());

-- Model performance - only admins can access
CREATE POLICY "Only admins can view model performance" ON public.nudging_model_performance
  FOR ALL USING (is_admin_user());

-- Add triggers for updated_at
CREATE TRIGGER update_fwpr_nudging_sessions_updated_at
  BEFORE UPDATE ON public.fwpr_nudging_sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_nudging_synthetic_training_data_updated_at
  BEFORE UPDATE ON public.nudging_synthetic_training_data
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_nudging_model_performance_updated_at
  BEFORE UPDATE ON public.nudging_model_performance
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
