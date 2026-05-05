
-- Create table for synthetic lifestyle training data
CREATE TABLE public.synthetic_lifestyle_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  data_type TEXT NOT NULL DEFAULT 'multimodal_bundle',
  ethnicity TEXT NOT NULL,
  fitzpatrick_type TEXT NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 15 AND age <= 82),
  lifestyle_profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  dietary_habits JSONB NOT NULL DEFAULT '{}'::jsonb,
  physical_activity JSONB NOT NULL DEFAULT '{}'::jsonb,
  sleep_cycles JSONB NOT NULL DEFAULT '{}'::jsonb,
  mental_wellbeing JSONB NOT NULL DEFAULT '{}'::jsonb,
  stress_levels JSONB NOT NULL DEFAULT '{}'::jsonb,
  disease_risks JSONB NOT NULL DEFAULT '{}'::jsonb,
  preventive_behaviors JSONB NOT NULL DEFAULT '{}'::jsonb,
  food_preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  religious_preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  temporal_drift_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  seasonal_variations JSONB NOT NULL DEFAULT '{}'::jsonb,
  age_transitions JSONB NOT NULL DEFAULT '{}'::jsonb,
  cultural_behaviors JSONB NOT NULL DEFAULT '{}'::jsonb,
  fairness_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  generation_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  modifiers TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies - Only super users can access synthetic lifestyle training data
ALTER TABLE public.synthetic_lifestyle_training_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super users can view all synthetic lifestyle training data" 
  ON public.synthetic_lifestyle_training_data 
  FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

CREATE POLICY "Super users can create synthetic lifestyle training data" 
  ON public.synthetic_lifestyle_training_data 
  FOR INSERT 
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

CREATE POLICY "Super users can update synthetic lifestyle training data" 
  ON public.synthetic_lifestyle_training_data 
  FOR UPDATE 
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

CREATE POLICY "Super users can delete synthetic lifestyle training data" 
  ON public.synthetic_lifestyle_training_data 
  FOR DELETE 
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

-- Add update trigger
CREATE TRIGGER update_synthetic_lifestyle_training_data_updated_at
  BEFORE UPDATE ON public.synthetic_lifestyle_training_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better query performance
CREATE INDEX idx_synthetic_lifestyle_user_id ON public.synthetic_lifestyle_training_data(user_id);
CREATE INDEX idx_synthetic_lifestyle_ethnicity ON public.synthetic_lifestyle_training_data(ethnicity);
CREATE INDEX idx_synthetic_lifestyle_fitzpatrick ON public.synthetic_lifestyle_training_data(fitzpatrick_type);
CREATE INDEX idx_synthetic_lifestyle_age ON public.synthetic_lifestyle_training_data(age);
CREATE INDEX idx_synthetic_lifestyle_created ON public.synthetic_lifestyle_training_data(created_at);
