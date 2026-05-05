
-- Add body_area_mapping table to store detailed body area selections
CREATE TABLE IF NOT EXISTS public.body_area_mappings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  dermatology_analysis_id UUID REFERENCES public.ai_dermatology_analyses(id),
  body_region TEXT NOT NULL, -- 'head', 'torso', 'arms', 'legs', etc.
  specific_area TEXT NOT NULL, -- 'forehead', 'left_shoulder', 'right_thigh', etc.
  coordinates JSONB DEFAULT '{}', -- x, y coordinates if using body map
  area_description TEXT,
  lesion_count INTEGER DEFAULT 1,
  area_size_cm2 NUMERIC DEFAULT NULL,
  anatomical_landmarks JSONB DEFAULT '{}',
  previous_conditions JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_body_area_mappings_user_id ON public.body_area_mappings(user_id);
CREATE INDEX IF NOT EXISTS idx_body_area_mappings_body_region ON public.body_area_mappings(body_region);
CREATE INDEX IF NOT EXISTS idx_body_area_mappings_dermatology_analysis_id ON public.body_area_mappings(dermatology_analysis_id);

-- Enable RLS
ALTER TABLE public.body_area_mappings ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own body area mappings" 
  ON public.body_area_mappings 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own body area mappings" 
  ON public.body_area_mappings 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own body area mappings" 
  ON public.body_area_mappings 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Update trigger
CREATE OR REPLACE FUNCTION public.update_body_area_mappings_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_body_area_mappings_updated_at
  BEFORE UPDATE ON public.body_area_mappings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_body_area_mappings_updated_at();
