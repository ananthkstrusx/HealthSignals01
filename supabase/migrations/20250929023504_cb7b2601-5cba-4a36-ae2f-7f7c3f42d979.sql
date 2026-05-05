-- Enhanced HRV Analysis System Tables

-- Create HRV analysis results table (if not exists)
CREATE TABLE IF NOT EXISTS public.hrv_analysis_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  scan_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  scan_duration INTEGER NOT NULL DEFAULT 60,
  
  -- Raw data
  rr_intervals JSONB NOT NULL DEFAULT '[]'::jsonb,
  sampling_rate NUMERIC NOT NULL DEFAULT 250,
  
  -- Time-domain metrics
  sdnn NUMERIC,
  rmssd NUMERIC,
  pnn50 NUMERIC,
  
  -- Frequency-domain metrics
  lf_power NUMERIC,
  hf_power NUMERIC,
  lf_hf_ratio NUMERIC,
  
  -- Non-linear metrics
  sd1 NUMERIC,
  sd2 NUMERIC,
  
  -- Classification and status
  sdnn_status TEXT,
  rmssd_status TEXT,
  lf_hf_status TEXT,
  overall_hrv_status TEXT,
  age_adjusted_percentile INTEGER,
  age_group TEXT,
  
  -- Quality metrics
  confidence_score NUMERIC,
  signal_quality NUMERIC,
  
  -- Clinical interpretation
  clinical_recommendations JSONB DEFAULT '[]'::jsonb,
  patient_summary TEXT,
  
  -- Processing metadata
  processing_metadata JSONB DEFAULT '{}'::jsonb,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create ML training data table for HRV
CREATE TABLE IF NOT EXISTS public.hrv_ml_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  
  -- Demographic data
  age INTEGER NOT NULL,
  gender TEXT NOT NULL,
  ethnicity TEXT,
  region TEXT,
  bmi NUMERIC,
  fitness_level TEXT,
  
  -- HRV metrics (synthetic)
  sdnn NUMERIC NOT NULL,
  rmssd NUMERIC NOT NULL,
  pnn50 NUMERIC NOT NULL,
  lf_power NUMERIC,
  hf_power NUMERIC,
  lf_hf_ratio NUMERIC,
  sd1 NUMERIC,
  sd2 NUMERIC,
  
  -- Labels and classifications
  hrv_classification TEXT NOT NULL,
  age_adjusted_percentile INTEGER,
  health_status TEXT,
  cardiovascular_risk TEXT,
  
  -- Training metadata
  training_dataset TEXT NOT NULL DEFAULT 'synthetic',
  generated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  model_version TEXT DEFAULT 'v1.0',
  quality_score NUMERIC DEFAULT 0.85,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create HRV dashboard widget preferences
CREATE TABLE IF NOT EXISTS public.hrv_dashboard_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  
  -- Widget display preferences
  preferred_metrics JSONB DEFAULT '["sdnn", "rmssd", "lf_hf_ratio"]'::jsonb,
  color_coding_enabled BOOLEAN DEFAULT true,
  trend_period_days INTEGER DEFAULT 30,
  show_age_adjusted BOOLEAN DEFAULT true,
  
  -- Alert preferences
  enable_alerts BOOLEAN DEFAULT true,
  alert_thresholds JSONB DEFAULT '{}'::jsonb,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.hrv_analysis_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hrv_ml_training_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hrv_dashboard_preferences ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for hrv_analysis_results
CREATE POLICY "Users can view their own HRV analysis results"
ON public.hrv_analysis_results
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own HRV analysis results"
ON public.hrv_analysis_results
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own HRV analysis results"
ON public.hrv_analysis_results
FOR UPDATE
USING (auth.uid() = user_id);

-- Create RLS policies for ML training data (restricted access)
CREATE POLICY "Restricted access to HRV ML training data"
ON public.hrv_ml_training_data
FOR ALL
USING (
  auth.uid() = user_id OR 
  (auth.jwt() ->> 'email') IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai')
);

-- Create RLS policies for dashboard preferences
CREATE POLICY "Users can manage their own HRV dashboard preferences"
ON public.hrv_dashboard_preferences
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_hrv_analysis_user_scan_date 
ON public.hrv_analysis_results(user_id, scan_date DESC);

CREATE INDEX IF NOT EXISTS idx_hrv_ml_training_demographics 
ON public.hrv_ml_training_data(age, gender, ethnicity, region);

-- Create function for updating timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_hrv_analysis_results_updated_at
  BEFORE UPDATE ON public.hrv_analysis_results
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_hrv_dashboard_preferences_updated_at
  BEFORE UPDATE ON public.hrv_dashboard_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();