
-- Create synthetic_training_data table for ML training data storage
CREATE TABLE public.synthetic_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users,
  data JSONB NOT NULL DEFAULT '{}',
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create validation_data table for validation data storage
CREATE TABLE public.validation_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users,
  data JSONB NOT NULL DEFAULT '{}',
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies for synthetic_training_data
ALTER TABLE public.synthetic_training_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own synthetic training data"
  ON public.synthetic_training_data
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own synthetic training data"
  ON public.synthetic_training_data
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own synthetic training data"
  ON public.synthetic_training_data
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Add RLS policies for validation_data
ALTER TABLE public.validation_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own validation data"
  ON public.validation_data
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own validation data"
  ON public.validation_data
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own validation data"
  ON public.validation_data
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Create updated_at triggers
CREATE TRIGGER update_synthetic_training_data_updated_at
  BEFORE UPDATE ON public.synthetic_training_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_validation_data_updated_at
  BEFORE UPDATE ON public.validation_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
