
-- Create table for synthetic biomarker training data
CREATE TABLE public.synthetic_biomarker_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  
  -- Demographics
  ethnicity TEXT NOT NULL CHECK (ethnicity IN ('American', 'Indian', 'Singaporean', 'Malaysian', 'Chinese', 'Middle Eastern', 'Australian', 'British', 'Vietnamese', 'Indonesian', 'Thai')),
  fitzpatrick_scale TEXT NOT NULL CHECK (fitzpatrick_scale IN ('I', 'II', 'III', 'IV', 'V', 'VI')),
  age INTEGER NOT NULL CHECK (age >= 15 AND age <= 82),
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female', 'other')),
  
  -- Physical measurements
  height_cm NUMERIC NOT NULL CHECK (height_cm > 0),
  weight_kg NUMERIC NOT NULL CHECK (weight_kg > 0),
  bmi NUMERIC GENERATED ALWAYS AS (weight_kg / POWER(height_cm / 100, 2)) STORED,
  
  -- Vitals
  heart_rate INTEGER CHECK (heart_rate > 0 AND heart_rate < 300),
  blood_pressure_systolic INTEGER CHECK (blood_pressure_systolic > 0 AND blood_pressure_systolic < 300),
  blood_pressure_diastolic INTEGER CHECK (blood_pressure_diastolic > 0 AND blood_pressure_diastolic < 200),
  spo2 NUMERIC CHECK (spo2 >= 70 AND spo2 <= 100),
  respiratory_rate INTEGER CHECK (respiratory_rate > 0 AND respiratory_rate < 60),
  temperature_celsius NUMERIC CHECK (temperature_celsius > 30 AND temperature_celsius < 50),
  hrv_rmssd NUMERIC CHECK (hrv_rmssd >= 0),
  hydration_percentage NUMERIC CHECK (hydration_percentage >= 0 AND hydration_percentage <= 100),
  fatigue_percentage NUMERIC CHECK (fatigue_percentage >= 0 AND fatigue_percentage <= 100),
  
  -- Biomarkers
  hemoglobin NUMERIC CHECK (hemoglobin > 0),
  hba1c NUMERIC CHECK (hba1c > 0),
  total_cholesterol NUMERIC CHECK (total_cholesterol > 0),
  hdl_cholesterol NUMERIC CHECK (hdl_cholesterol > 0),
  ldl_cholesterol NUMERIC CHECK (ldl_cholesterol > 0),
  triglycerides NUMERIC CHECK (triglycerides > 0),
  glucose NUMERIC CHECK (glucose > 0),
  bilirubin NUMERIC CHECK (bilirubin > 0),
  creatinine NUMERIC CHECK (creatinine > 0),
  
  -- Health profiles and conditions
  has_cardiac_condition BOOLEAN DEFAULT FALSE,
  has_cardiovascular_condition BOOLEAN DEFAULT FALSE,
  has_diabetes BOOLEAN DEFAULT FALSE,
  has_hypertension BOOLEAN DEFAULT FALSE,
  has_copd BOOLEAN DEFAULT FALSE,
  has_ckd BOOLEAN DEFAULT FALSE,
  has_liver_disease BOOLEAN DEFAULT FALSE,
  has_congenital_jaundice BOOLEAN DEFAULT FALSE,
  
  -- Lifestyle factors
  lifestyle_score INTEGER CHECK (lifestyle_score >= 1 AND lifestyle_score <= 10),
  diet_nutrition_score INTEGER CHECK (diet_nutrition_score >= 1 AND diet_nutrition_score <= 10),
  
  -- Metadata
  synthetic_profile_metadata JSONB DEFAULT '{}',
  training_metadata JSONB DEFAULT '{}',
  diversity_audit_data JSONB DEFAULT '{}',
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies - only super users can access
ALTER TABLE public.synthetic_biomarker_training_data ENABLE ROW LEVEL SECURITY;

-- Super users can do everything
CREATE POLICY "Super users can manage synthetic training data" 
  ON public.synthetic_biomarker_training_data 
  FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'super_user'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'super_user'
    )
  );

-- Create index for performance
CREATE INDEX idx_synthetic_biomarker_training_ethnicity ON public.synthetic_biomarker_training_data(ethnicity);
CREATE INDEX idx_synthetic_biomarker_training_fitzpatrick ON public.synthetic_biomarker_training_data(fitzpatrick_scale);
CREATE INDEX idx_synthetic_biomarker_training_age ON public.synthetic_biomarker_training_data(age);
CREATE INDEX idx_synthetic_biomarker_training_user ON public.synthetic_biomarker_training_data(user_id);

-- Add trigger for updated_at
CREATE TRIGGER update_synthetic_biomarker_training_data_updated_at
  BEFORE UPDATE ON public.synthetic_biomarker_training_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
