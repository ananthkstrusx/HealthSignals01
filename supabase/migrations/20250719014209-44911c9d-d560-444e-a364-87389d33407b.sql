
-- Create a table for Bland-Altman validation results
CREATE TABLE public.bland_altman_validations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  biomarker_name TEXT NOT NULL,
  prediction_values NUMERIC[] NOT NULL,
  reference_values NUMERIC[] NOT NULL,
  mean_difference NUMERIC NOT NULL,
  std_difference NUMERIC NOT NULL,
  upper_loa NUMERIC NOT NULL,
  lower_loa NUMERIC NOT NULL,
  correlation_coefficient NUMERIC,
  validation_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  sample_size INTEGER NOT NULL,
  validation_prompt TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add Row Level Security
ALTER TABLE public.bland_altman_validations ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own validation results" 
  ON public.bland_altman_validations 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own validation results" 
  ON public.bland_altman_validations 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own validation results" 
  ON public.bland_altman_validations 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Add trigger for updated_at
CREATE TRIGGER update_bland_altman_validations_updated_at
  BEFORE UPDATE ON public.bland_altman_validations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
