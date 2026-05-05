
-- Create table for PyTorch HRV analysis results
CREATE TABLE public.pytorch_hrv_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  rppg_signal_data JSONB NOT NULL DEFAULT '{}',
  hrv_classification TEXT NOT NULL, -- 'low', 'moderate', 'high'
  confidence_scores JSONB NOT NULL DEFAULT '{}', -- {low: 0.1, moderate: 0.2, high: 0.7}
  processing_metadata JSONB DEFAULT '{}',
  fitzpatrick_calibration JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create table for health attribution analysis
CREATE TABLE public.health_attribution_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  input_vector JSONB NOT NULL DEFAULT '{}', -- HRV, sleep, AQI, biomarkers
  attribution_weights JSONB NOT NULL DEFAULT '{}', -- causal contributions
  fatigue_risk_score NUMERIC,
  inflammation_risk_score NUMERIC,
  environmental_stress_score NUMERIC,
  processing_metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create table for PyTorch-powered lifestyle recommendations
CREATE TABLE public.pytorch_lifestyle_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  situation_analysis JSONB NOT NULL DEFAULT '{}',
  health_insights JSONB NOT NULL DEFAULT '{}',
  recommendation_vector JSONB NOT NULL DEFAULT '{}',
  explainability_data JSONB DEFAULT '{}', -- Captum attributions, attention maps
  fitzpatrick_adjustments JSONB DEFAULT '{}',
  trust_weight NUMERIC DEFAULT 0.5,
  user_adoption_rate NUMERIC DEFAULT 0.0,
  rl_feedback_data JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create table for reinforcement learning feedback
CREATE TABLE public.pytorch_rl_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  recommendation_id UUID REFERENCES pytorch_lifestyle_recommendations(id),
  action_taken BOOLEAN DEFAULT false,
  feedback_score NUMERIC, -- user satisfaction rating
  adoption_timestamp TIMESTAMP WITH TIME ZONE,
  behavioral_context JSONB DEFAULT '{}',
  model_update_metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on all PyTorch tables
ALTER TABLE public.pytorch_hrv_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_attribution_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pytorch_lifestyle_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pytorch_rl_feedback ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for PyTorch HRV analyses
CREATE POLICY "Users can manage their own HRV analyses" ON public.pytorch_hrv_analyses
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Create RLS policies for health attribution analyses
CREATE POLICY "Users can manage their own attribution analyses" ON public.health_attribution_analyses
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Create RLS policies for PyTorch lifestyle recommendations
CREATE POLICY "Users can manage their own pytorch recommendations" ON public.pytorch_lifestyle_recommendations
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Create RLS policies for RL feedback
CREATE POLICY "Users can manage their own RL feedback" ON public.pytorch_rl_feedback
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION update_pytorch_tables_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_pytorch_hrv_analyses_updated_at
  BEFORE UPDATE ON pytorch_hrv_analyses
  FOR EACH ROW EXECUTE FUNCTION update_pytorch_tables_updated_at();

CREATE TRIGGER update_health_attribution_analyses_updated_at
  BEFORE UPDATE ON health_attribution_analyses
  FOR EACH ROW EXECUTE FUNCTION update_pytorch_tables_updated_at();

CREATE TRIGGER update_pytorch_lifestyle_recommendations_updated_at
  BEFORE UPDATE ON pytorch_lifestyle_recommendations
  FOR EACH ROW EXECUTE FUNCTION update_pytorch_tables_updated_at();
