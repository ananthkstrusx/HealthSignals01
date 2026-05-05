
-- Create table to store red flagged biomarkers and vitals
CREATE TABLE public.biomarker_red_flags (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  reading_id uuid NOT NULL,
  parameter_name text NOT NULL,
  parameter_value numeric NOT NULL,
  parameter_type text NOT NULL, -- 'vital' or 'biomarker'
  flag_reason text NOT NULL,
  normal_range_min numeric,
  normal_range_max numeric,
  flagged_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Add RLS policies
ALTER TABLE public.biomarker_red_flags ENABLE ROW LEVEL SECURITY;

-- Users can only see their own red flags
CREATE POLICY "Users can view their own red flags" 
  ON public.biomarker_red_flags 
  FOR SELECT 
  USING (auth.uid() = user_id);

-- Users can create their own red flags
CREATE POLICY "Users can create their own red flags" 
  ON public.biomarker_red_flags 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own red flags
CREATE POLICY "Users can update their own red flags" 
  ON public.biomarker_red_flags 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Users can delete their own red flags
CREATE POLICY "Users can delete their own red flags" 
  ON public.biomarker_red_flags 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_biomarker_red_flags_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_biomarker_red_flags
  BEFORE UPDATE ON public.biomarker_red_flags
  FOR EACH ROW
  EXECUTE FUNCTION public.update_biomarker_red_flags_updated_at();
