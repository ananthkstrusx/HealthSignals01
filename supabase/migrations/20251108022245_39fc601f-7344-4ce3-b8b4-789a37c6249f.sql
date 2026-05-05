-- Create tables for VitalFusion medical data with proper RLS policies

-- VitalFusion Results (replaces vitalfusion-history in localStorage)
CREATE TABLE IF NOT EXISTS public.vitalfusion_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  -- Vitals data
  vitals JSONB,
  metabolic JSONB,
  electrolytes JSONB,
  renal JSONB,
  cognitive JSONB,
  composite_scores JSONB,
  
  -- Metadata
  processing_metadata JSONB,
  quality_metrics JSONB,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- VitalFusion User Profiles (replaces vitalfusion-user-profile in localStorage)
CREATE TABLE IF NOT EXISTS public.vitalfusion_user_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  
  -- Basic demographics
  age INTEGER,
  gender TEXT,
  height NUMERIC,
  weight NUMERIC,
  bmi NUMERIC,
  
  -- Medical history
  medical_conditions TEXT[],
  medications TEXT[],
  allergies TEXT[],
  
  -- Lifestyle factors
  smoking_status TEXT,
  alcohol_consumption TEXT,
  exercise_frequency TEXT,
  
  -- Additional profile data
  profile_data JSONB,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- ML Calibration Data (replaces vitalfusion-ml-calibrations in localStorage)
CREATE TABLE IF NOT EXISTS public.vitalfusion_ml_calibrations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  calibration_type TEXT NOT NULL,
  calibration_data JSONB NOT NULL,
  model_version TEXT,
  accuracy_metrics JSONB,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Layered Corrections (replaces vitalfusion-layered-corrections in localStorage)
CREATE TABLE IF NOT EXISTS public.vitalfusion_layered_corrections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  result_id UUID REFERENCES public.vitalfusion_results(id) ON DELETE CASCADE,
  
  correction_type TEXT NOT NULL,
  original_values JSONB NOT NULL,
  corrected_values JSONB NOT NULL,
  correction_metadata JSONB,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_vitalfusion_results_user_timestamp 
  ON public.vitalfusion_results(user_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_vitalfusion_ml_calibrations_user 
  ON public.vitalfusion_ml_calibrations(user_id);
CREATE INDEX IF NOT EXISTS idx_vitalfusion_corrections_user 
  ON public.vitalfusion_layered_corrections(user_id);
CREATE INDEX IF NOT EXISTS idx_vitalfusion_corrections_result 
  ON public.vitalfusion_layered_corrections(result_id);

-- Enable Row Level Security
ALTER TABLE public.vitalfusion_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vitalfusion_user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vitalfusion_ml_calibrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vitalfusion_layered_corrections ENABLE ROW LEVEL SECURITY;

-- RLS Policies for vitalfusion_results
CREATE POLICY "Users can view their own VitalFusion results"
  ON public.vitalfusion_results FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own VitalFusion results"
  ON public.vitalfusion_results FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own VitalFusion results"
  ON public.vitalfusion_results FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own VitalFusion results"
  ON public.vitalfusion_results FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for vitalfusion_user_profiles
CREATE POLICY "Users can view their own VitalFusion profile"
  ON public.vitalfusion_user_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own VitalFusion profile"
  ON public.vitalfusion_user_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own VitalFusion profile"
  ON public.vitalfusion_user_profiles FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own VitalFusion profile"
  ON public.vitalfusion_user_profiles FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for vitalfusion_ml_calibrations
CREATE POLICY "Users can view their own ML calibrations"
  ON public.vitalfusion_ml_calibrations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own ML calibrations"
  ON public.vitalfusion_ml_calibrations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ML calibrations"
  ON public.vitalfusion_ml_calibrations FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own ML calibrations"
  ON public.vitalfusion_ml_calibrations FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for vitalfusion_layered_corrections
CREATE POLICY "Users can view their own layered corrections"
  ON public.vitalfusion_layered_corrections FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own layered corrections"
  ON public.vitalfusion_layered_corrections FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own layered corrections"
  ON public.vitalfusion_layered_corrections FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own layered corrections"
  ON public.vitalfusion_layered_corrections FOR DELETE
  USING (auth.uid() = user_id);

-- Create triggers for automatic timestamp updates
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_vitalfusion_results_updated_at
  BEFORE UPDATE ON public.vitalfusion_results
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_vitalfusion_user_profiles_updated_at
  BEFORE UPDATE ON public.vitalfusion_user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_vitalfusion_ml_calibrations_updated_at
  BEFORE UPDATE ON public.vitalfusion_ml_calibrations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_vitalfusion_layered_corrections_updated_at
  BEFORE UPDATE ON public.vitalfusion_layered_corrections
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();