-- Create bio_resilience_readings table for storing novel wellness metrics
CREATE TABLE public.bio_resilience_readings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  scan_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  scan_duration INTEGER DEFAULT 0,
  
  -- Core Bio-resilience Metrics
  hydration_index_percent NUMERIC,
  fatigue_index_score NUMERIC,
  stress_load_index NUMERIC,
  bioresilience_score NUMERIC,
  
  -- Alert Levels
  hydration_alert TEXT CHECK (hydration_alert IN ('normal', 'mild_risk', 'red_flag')),
  fatigue_alert TEXT CHECK (fatigue_alert IN ('normal', 'elevated', 'red_flag')),
  stress_alert TEXT CHECK (stress_alert IN ('normal', 'elevated', 'red_flag')),
  bioresilience_alert TEXT CHECK (bioresilience_alert IN ('optimal', 'borderline', 'red_flag')),
  
  -- Processing Metadata
  confidence_score NUMERIC,
  signal_quality TEXT CHECK (signal_quality IN ('low', 'medium', 'high')),
  processing_metadata JSONB DEFAULT '{}',
  
  -- Derived Features Used
  derived_features JSONB DEFAULT '{}',
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.bio_resilience_readings ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own bio-resilience readings" 
ON public.bio_resilience_readings 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own bio-resilience readings" 
ON public.bio_resilience_readings 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own bio-resilience readings" 
ON public.bio_resilience_readings 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_bio_resilience_readings_updated_at
BEFORE UPDATE ON public.bio_resilience_readings
FOR EACH ROW
EXECUTE FUNCTION public.update_modified_column();