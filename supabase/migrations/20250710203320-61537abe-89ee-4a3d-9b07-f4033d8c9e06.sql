-- Create table for synthetic biomarker training data
CREATE TABLE public.synthetic_biomarker_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  age INTEGER NOT NULL,
  fitzpatrick_type TEXT NOT NULL CHECK (fitzpatrick_type IN ('I', 'II', 'III', 'IV', 'V', 'VI')),
  ethnicity TEXT NOT NULL,
  vitals JSONB NOT NULL DEFAULT '{}',
  biomarkers JSONB NOT NULL DEFAULT '{}',
  risk_scores JSONB NOT NULL DEFAULT '{}',
  generated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  dataset_version TEXT NOT NULL DEFAULT '1.0',
  training_purpose TEXT NOT NULL DEFAULT 'biomarker_ml_enhancement',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.synthetic_biomarker_training_data ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own synthetic training data" 
ON public.synthetic_biomarker_training_data 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own synthetic training data" 
ON public.synthetic_biomarker_training_data 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own synthetic training data" 
ON public.synthetic_biomarker_training_data 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_synthetic_biomarker_training_data_updated_at
BEFORE UPDATE ON public.synthetic_biomarker_training_data
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();