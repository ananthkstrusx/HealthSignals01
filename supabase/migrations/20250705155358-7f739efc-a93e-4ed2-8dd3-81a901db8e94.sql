
-- Create table for comprehensive synthetic dermatology training data
CREATE TABLE public.synthetic_dermatology_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  data_type TEXT NOT NULL DEFAULT 'synthetic_dermatology_image',
  ethnicity TEXT NOT NULL,
  fitzpatrick_type TEXT NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 15 AND age <= 82),
  skin_condition TEXT NOT NULL,
  body_location TEXT NOT NULL,
  image_url TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies
ALTER TABLE public.synthetic_dermatology_training_data ENABLE ROW LEVEL SECURITY;

-- Only super users can access synthetic dermatology training data
CREATE POLICY "Super users can view all synthetic dermatology training data" 
  ON public.synthetic_dermatology_training_data 
  FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

CREATE POLICY "Super users can create synthetic dermatology training data" 
  ON public.synthetic_dermatology_training_data 
  FOR INSERT 
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

CREATE POLICY "Super users can update synthetic dermatology training data" 
  ON public.synthetic_dermatology_training_data 
  FOR UPDATE 
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

CREATE POLICY "Super users can delete synthetic dermatology training data" 
  ON public.synthetic_dermatology_training_data 
  FOR DELETE 
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'super_user'
  ));

-- Add update trigger
CREATE TRIGGER update_synthetic_dermatology_training_data_updated_at
  BEFORE UPDATE ON public.synthetic_dermatology_training_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better query performance
CREATE INDEX idx_synthetic_dermatology_user_id ON public.synthetic_dermatology_training_data(user_id);
CREATE INDEX idx_synthetic_dermatology_ethnicity ON public.synthetic_dermatology_training_data(ethnicity);
CREATE INDEX idx_synthetic_dermatology_fitzpatrick ON public.synthetic_dermatology_training_data(fitzpatrick_type);
CREATE INDEX idx_synthetic_dermatology_age ON public.synthetic_dermatology_training_data(age);
CREATE INDEX idx_synthetic_dermatology_condition ON public.synthetic_dermatology_training_data(skin_condition);
CREATE INDEX idx_synthetic_dermatology_created ON public.synthetic_dermatology_training_data(created_at);
