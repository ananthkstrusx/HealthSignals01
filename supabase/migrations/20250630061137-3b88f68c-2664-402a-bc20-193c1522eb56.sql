
-- Create enhanced vitals tracking table
CREATE TABLE IF NOT EXISTS public.enhanced_vitals_readings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  reading_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  heart_rate INTEGER,
  blood_pressure_systolic INTEGER,
  blood_pressure_diastolic INTEGER,
  respiratory_rate INTEGER,
  oxygen_saturation NUMERIC(5,2),
  body_temperature NUMERIC(4,1),
  heart_rate_variability NUMERIC(6,2),
  pulse_pressure INTEGER,
  mean_arterial_pressure NUMERIC(6,2),
  perfusion_index NUMERIC(4,2),
  stress_level INTEGER,
  confidence_score INTEGER DEFAULT 85,
  scan_duration INTEGER DEFAULT 60,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create advanced biomarkers table
CREATE TABLE IF NOT EXISTS public.advanced_biomarkers_readings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  reading_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  hemoglobin NUMERIC(4,1),
  hematocrit NUMERIC(4,1),
  hba1c NUMERIC(4,2),
  blood_glucose INTEGER,
  total_cholesterol INTEGER,
  ldl_cholesterol INTEGER,
  hdl_cholesterol INTEGER,
  triglycerides INTEGER,
  bilirubin NUMERIC(4,2),
  albumin NUMERIC(4,1),
  creatinine NUMERIC(4,2),
  blood_urea_nitrogen INTEGER,
  stpi_score NUMERIC(6,3),
  melanin_index NUMERIC(6,3),
  custom_biomarker_index NUMERIC(6,3),
  inflammatory_markers JSONB DEFAULT '{}',
  metabolic_markers JSONB DEFAULT '{}',
  confidence_score INTEGER DEFAULT 85,
  processing_metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create comprehensive risk analysis table
CREATE TABLE IF NOT EXISTS public.comprehensive_risk_analysis (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  vitals_reading_id UUID REFERENCES public.enhanced_vitals_readings(id),
  biomarkers_reading_id UUID REFERENCES public.advanced_biomarkers_readings(id),
  analysis_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  cardiovascular_risk_score NUMERIC(5,2) NOT NULL,
  cardiovascular_risk_level TEXT NOT NULL,
  diabetes_risk_score NUMERIC(5,2) NOT NULL,
  diabetes_risk_level TEXT NOT NULL,
  metabolic_risk_score NUMERIC(5,2) NOT NULL,
  metabolic_risk_level TEXT NOT NULL,
  hypertension_risk_score NUMERIC(5,2) NOT NULL,
  hypertension_risk_level TEXT NOT NULL,
  overall_health_risk_score NUMERIC(5,2) NOT NULL,
  overall_health_risk_level TEXT NOT NULL,
  risk_factors JSONB NOT NULL DEFAULT '{}',
  clinical_recommendations TEXT[] DEFAULT '{}',
  lifestyle_recommendations TEXT[] DEFAULT '{}',
  follow_up_recommendations TEXT[] DEFAULT '{}',
  confidence_breakdown JSONB DEFAULT '{}',
  model_version TEXT DEFAULT 'v2.1',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create biomarker visualization preferences
CREATE TABLE IF NOT EXISTS public.biomarker_visualization_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  chart_type TEXT NOT NULL DEFAULT 'line',
  time_period_days INTEGER NOT NULL DEFAULT 30,
  parameters_to_show TEXT[] NOT NULL DEFAULT '{}',
  color_scheme TEXT DEFAULT 'blue',
  show_trend_lines BOOLEAN DEFAULT true,
  show_normal_ranges BOOLEAN DEFAULT true,
  auto_refresh BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Add RLS policies
ALTER TABLE public.enhanced_vitals_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advanced_biomarkers_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comprehensive_risk_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biomarker_visualization_preferences ENABLE ROW LEVEL SECURITY;

-- Vitals RLS policies
CREATE POLICY "Users can view their own vitals readings" 
  ON public.enhanced_vitals_readings 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own vitals readings" 
  ON public.enhanced_vitals_readings 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own vitals readings" 
  ON public.enhanced_vitals_readings 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Biomarkers RLS policies
CREATE POLICY "Users can view their own biomarkers readings" 
  ON public.advanced_biomarkers_readings 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own biomarkers readings" 
  ON public.advanced_biomarkers_readings 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own biomarkers readings" 
  ON public.advanced_biomarkers_readings 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Risk analysis RLS policies
CREATE POLICY "Users can view their own risk analysis" 
  ON public.comprehensive_risk_analysis 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own risk analysis" 
  ON public.comprehensive_risk_analysis 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Visualization preferences RLS policies
CREATE POLICY "Users can view their own visualization preferences" 
  ON public.biomarker_visualization_preferences 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own visualization preferences" 
  ON public.biomarker_visualization_preferences 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own visualization preferences" 
  ON public.biomarker_visualization_preferences 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Add update triggers
CREATE OR REPLACE FUNCTION update_enhanced_vitals_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_advanced_biomarkers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_comprehensive_risk_analysis_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_biomarker_visualization_preferences_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
CREATE TRIGGER update_enhanced_vitals_readings_updated_at
  BEFORE UPDATE ON public.enhanced_vitals_readings
  FOR EACH ROW EXECUTE FUNCTION update_enhanced_vitals_updated_at();

CREATE TRIGGER update_advanced_biomarkers_readings_updated_at
  BEFORE UPDATE ON public.advanced_biomarkers_readings
  FOR EACH ROW EXECUTE FUNCTION update_advanced_biomarkers_updated_at();

CREATE TRIGGER update_comprehensive_risk_analysis_updated_at
  BEFORE UPDATE ON public.comprehensive_risk_analysis
  FOR EACH ROW EXECUTE FUNCTION update_comprehensive_risk_analysis_updated_at();

CREATE TRIGGER update_biomarker_visualization_preferences_updated_at
  BEFORE UPDATE ON public.biomarker_visualization_preferences
  FOR EACH ROW EXECUTE FUNCTION update_biomarker_visualization_preferences_updated_at();
