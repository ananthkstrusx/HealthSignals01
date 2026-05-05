-- Create HRV analysis results table
CREATE TABLE IF NOT EXISTS public.hrv_analysis_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  scan_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  scan_duration INTEGER DEFAULT 60,
  rr_intervals NUMERIC[] NOT NULL,
  sampling_rate NUMERIC NOT NULL DEFAULT 30,
  sdnn NUMERIC NOT NULL,
  rmssd NUMERIC NOT NULL,
  pnn50 NUMERIC NOT NULL,
  lf_power NUMERIC,
  hf_power NUMERIC,
  lf_hf_ratio NUMERIC,
  sd1 NUMERIC,
  sd2 NUMERIC,
  age INTEGER,
  age_adjusted_percentile NUMERIC,
  age_group TEXT,
  sdnn_status TEXT NOT NULL,
  rmssd_status TEXT NOT NULL,
  lf_hf_status TEXT NOT NULL,
  overall_hrv_status TEXT NOT NULL,
  confidence_score NUMERIC NOT NULL DEFAULT 0.85,
  signal_quality NUMERIC NOT NULL DEFAULT 0.8,
  clinical_recommendations JSONB DEFAULT '[]'::jsonb,
  patient_summary TEXT,
  processing_metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create HRV ML training sessions table (restricted access)
CREATE TABLE IF NOT EXISTS public.hrv_ml_training_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  session_name TEXT NOT NULL,
  training_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  demographic_filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  training_status TEXT NOT NULL DEFAULT 'pending',
  current_epoch INTEGER DEFAULT 0,
  total_epochs INTEGER DEFAULT 100,
  training_loss NUMERIC,
  validation_loss NUMERIC,
  accuracy NUMERIC,
  precision_metrics JSONB DEFAULT '{}'::jsonb,
  recall_metrics JSONB DEFAULT '{}'::jsonb,
  total_samples INTEGER DEFAULT 0,
  demographic_distribution JSONB DEFAULT '{}'::jsonb,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.hrv_analysis_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hrv_ml_training_sessions ENABLE ROW LEVEL SECURITY;