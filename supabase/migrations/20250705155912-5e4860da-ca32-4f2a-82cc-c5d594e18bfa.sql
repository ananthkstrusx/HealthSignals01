
-- Create table for synthetic cognitive training data
CREATE TABLE public.synthetic_cognitive_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  data_type TEXT NOT NULL DEFAULT 'multimodal_cognitive_bundle',
  ethnicity TEXT NOT NULL,
  fitzpatrick_type TEXT NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 15 AND age <= 82),
  cognitive_profile TEXT NOT NULL,
  behavioral_features JSONB NOT NULL DEFAULT '{}'::jsonb,
  physiological_features JSONB NOT NULL DEFAULT '{}'::jsonb,
  neurocognitive_biomarkers JSONB NOT NULL DEFAULT '{}'::jsonb,
  emotion_signals JSONB NOT NULL DEFAULT '{}'::jsonb,
  attention_metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  memory_metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  fairness_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  generation_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  modifiers TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies - Only super users can access synthetic cognitive training data
ALTER TABLE public.synthetic_cognitive_training_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super users can view all synthetic cognitive training data" 
  ON public.synthetic_cognitive_training_data 
  FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

CREATE POLICY "Super users can create synthetic cognitive training data" 
  ON public.synthetic_cognitive_training_data 
  FOR INSERT 
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

CREATE POLICY "Super users can update synthetic cognitive training data" 
  ON public.synthetic_cognitive_training_data 
  FOR UPDATE 
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

CREATE POLICY "Super users can delete synthetic cognitive training data" 
  ON public.synthetic_cognitive_training_data 
  FOR DELETE 
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

-- Add update trigger
CREATE TRIGGER update_synthetic_cognitive_training_data_updated_at
  BEFORE UPDATE ON public.synthetic_cognitive_training_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better query performance
CREATE INDEX idx_synthetic_cognitive_user_id ON public.synthetic_cognitive_training_data(user_id);
CREATE INDEX idx_synthetic_cognitive_ethnicity ON public.synthetic_cognitive_training_data(ethnicity);
CREATE INDEX idx_synthetic_cognitive_fitzpatrick ON public.synthetic_cognitive_training_data(fitzpatrick_type);
CREATE INDEX idx_synthetic_cognitive_age ON public.synthetic_cognitive_training_data(age);
CREATE INDEX idx_synthetic_cognitive_profile ON public.synthetic_cognitive_training_data(cognitive_profile);
CREATE INDEX idx_synthetic_cognitive_created ON public.synthetic_cognitive_training_data(created_at);
