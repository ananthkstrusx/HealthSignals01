-- Recreate the ai_biomarker_readings table temporarily until all code is migrated
-- This is a rollback to prevent build failures

CREATE TABLE IF NOT EXISTS public.ai_biomarker_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  scan_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  scan_type TEXT,
  scan_duration INTEGER,
  vitals JSONB DEFAULT '{}'::jsonb,
  vitals_raw JSONB DEFAULT '{}'::jsonb,
  biomarkers JSONB DEFAULT '{}'::jsonb,
  biomarkers_raw JSONB DEFAULT '{}'::jsonb,
  research_biomarkers JSONB DEFAULT '{}'::jsonb,
  risk_scores JSONB DEFAULT '{}'::jsonb,
  od_values JSONB DEFAULT '{}'::jsonb,
  confidence_score INTEGER,
  calibration_metadata JSONB DEFAULT '{}'::jsonb,
  proprietary_formulae JSONB DEFAULT '{}'::jsonb,
  synthetic_profile JSONB DEFAULT '{}'::jsonb,
  time_context_metadata JSONB DEFAULT '{}'::jsonb,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ai_biomarker_readings ENABLE ROW LEVEL SECURITY;

-- Create basic RLS policies
CREATE POLICY "Users can view own readings" ON public.ai_biomarker_readings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own readings" ON public.ai_biomarker_readings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own readings" ON public.ai_biomarker_readings
  FOR UPDATE USING (auth.uid() = user_id);

-- Add comment
COMMENT ON TABLE public.ai_biomarker_readings IS 'DEPRECATED: Legacy table kept for backward compatibility. New scans use acuvital_scans + acuvital_outputs.';