
-- Create table for synthetic symptom training data
CREATE TABLE public.synthetic_symptom_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  data_type TEXT NOT NULL DEFAULT 'structured_QA_bundle',
  ethnicity TEXT NOT NULL,
  fitzpatrick_type TEXT NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 15 AND age <= 82),
  symptom_category TEXT NOT NULL,
  symptom_profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  disease_mappings JSONB NOT NULL DEFAULT '{}'::jsonb,
  severity_levels JSONB NOT NULL DEFAULT '{}'::jsonb,
  diagnostic_uncertainty JSONB NOT NULL DEFAULT '{}'::jsonb,
  qa_pairs JSONB NOT NULL DEFAULT '[]'::jsonb,
  medalpaca_features JSONB NOT NULL DEFAULT '{}'::jsonb,
  pytorch_embeddings JSONB NOT NULL DEFAULT '{}'::jsonb,
  fairness_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  generation_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  modifiers TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies - Only super users can access synthetic symptom training data
ALTER TABLE public.synthetic_symptom_training_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super users can view all synthetic symptom training data" 
  ON public.synthetic_symptom_training_data 
  FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

CREATE POLICY "Super users can create synthetic symptom training data" 
  ON public.synthetic_symptom_training_data 
  FOR INSERT 
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

CREATE POLICY "Super users can update synthetic symptom training data" 
  ON public.synthetic_symptom_training_data 
  FOR UPDATE 
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

CREATE POLICY "Super users can delete synthetic symptom training data" 
  ON public.synthetic_symptom_training_data 
  FOR DELETE 
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

-- Add update trigger
CREATE TRIGGER update_synthetic_symptom_training_data_updated_at
  BEFORE UPDATE ON public.synthetic_symptom_training_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better query performance
CREATE INDEX idx_synthetic_symptom_user_id ON public.synthetic_symptom_training_data(user_id);
CREATE INDEX idx_synthetic_symptom_ethnicity ON public.synthetic_symptom_training_data(ethnicity);
CREATE INDEX idx_synthetic_symptom_fitzpatrick ON public.synthetic_symptom_training_data(fitzpatrick_type);
CREATE INDEX idx_synthetic_symptom_age ON public.synthetic_symptom_training_data(age);
CREATE INDEX idx_synthetic_symptom_category ON public.synthetic_symptom_training_data(symptom_category);
CREATE INDEX idx_synthetic_symptom_created ON public.synthetic_symptom_training_data(created_at);
