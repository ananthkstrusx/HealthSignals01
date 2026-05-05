-- VitalFusion Dev Tables and Functions
-- Phase 10: Database Schema for VitalFusion AI Dev

-- Table: vitalfusion_dev_profiles (User demographics for calibration)
CREATE TABLE public.vitalfusion_dev_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 1 AND age <= 120),
  sex TEXT NOT NULL CHECK (sex IN ('male', 'female', 'other')),
  fitzpatrick_type INTEGER NOT NULL CHECK (fitzpatrick_type BETWEEN 1 AND 6),
  height_cm NUMERIC CHECK (height_cm >= 50 AND height_cm <= 300),
  weight_kg NUMERIC CHECK (weight_kg >= 10 AND weight_kg <= 500),
  ethnicity TEXT,
  calibration_level TEXT DEFAULT 'L0_population' CHECK (calibration_level IN ('L0_population', 'L1_baseline', 'L2_contextual', 'L3_adaptive')),
  hr_baseline NUMERIC,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id)
);

-- Table: vitalfusion_dev_calibrations (Per-parameter calibration data)
CREATE TABLE public.vitalfusion_dev_calibrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  parameter TEXT NOT NULL,
  calibration_level TEXT NOT NULL CHECK (calibration_level IN ('L0_population', 'L1_baseline', 'L2_contextual', 'L3_adaptive')),
  alpha NUMERIC DEFAULT 1.0,
  beta NUMERIC DEFAULT 0.0,
  lab_anchor_value NUMERIC,
  lab_anchor_date DATE,
  context_tags JSONB DEFAULT '[]',
  quality_score NUMERIC CHECK (quality_score >= 0 AND quality_score <= 1),
  device_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Table: vitalfusion_dev_results (Scan results with full audit trail)
CREATE TABLE public.vitalfusion_dev_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  scan_timestamp TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  parameters JSONB NOT NULL DEFAULT '[]',
  sqi_score NUMERIC CHECK (sqi_score >= 0 AND sqi_score <= 1),
  calibration_level TEXT,
  context_tags JSONB DEFAULT '[]',
  raw_model_outputs JSONB,
  ai_corrections JSONB,
  device_id TEXT,
  verification_method TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Table: vitalfusion_scan_lockouts (Scan access lockout for failed verifications)
CREATE TABLE public.vitalfusion_scan_lockouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  device_id TEXT NOT NULL,
  is_locked BOOLEAN DEFAULT FALSE NOT NULL,
  locked_at TIMESTAMPTZ,
  locked_until TIMESTAMPTZ,
  failed_attempts INTEGER DEFAULT 0 NOT NULL,
  last_failed_attempt_at TIMESTAMPTZ,
  failure_reasons TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, device_id)
);

-- Table: vitalfusion_caregiver_authorizations (Multi-patient household support)
CREATE TABLE public.vitalfusion_caregiver_authorizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caregiver_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  patient_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  relationship TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  authorized_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(caregiver_id, patient_id)
);

-- Enable RLS on all tables
ALTER TABLE public.vitalfusion_dev_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vitalfusion_dev_calibrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vitalfusion_dev_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vitalfusion_scan_lockouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vitalfusion_caregiver_authorizations ENABLE ROW LEVEL SECURITY;

-- RLS Policies: vitalfusion_dev_profiles
CREATE POLICY "Users can view own profile" ON public.vitalfusion_dev_profiles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.vitalfusion_dev_profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.vitalfusion_dev_profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies: vitalfusion_dev_calibrations
CREATE POLICY "Users can view own calibrations" ON public.vitalfusion_dev_calibrations
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own calibrations" ON public.vitalfusion_dev_calibrations
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own calibrations" ON public.vitalfusion_dev_calibrations
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies: vitalfusion_dev_results
CREATE POLICY "Users can view own results" ON public.vitalfusion_dev_results
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own results" ON public.vitalfusion_dev_results
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- RLS Policies: vitalfusion_scan_lockouts
CREATE POLICY "Users can view own lockouts" ON public.vitalfusion_scan_lockouts
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- RLS Policies: vitalfusion_caregiver_authorizations
CREATE POLICY "Caregivers can view their authorizations" ON public.vitalfusion_caregiver_authorizations
  FOR SELECT TO authenticated USING (auth.uid() = caregiver_id OR auth.uid() = patient_id);

-- Function: Record scan verification failure
CREATE OR REPLACE FUNCTION public.record_scan_verification_failure(
  p_user_id UUID,
  p_device_id TEXT,
  p_failure_reason TEXT
)
RETURNS TABLE(
  is_now_locked BOOLEAN,
  failed_attempts INTEGER,
  locked_until TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lockout_threshold INTEGER := 3;
  v_lockout_duration INTERVAL := '2 hours';
  v_current_attempts INTEGER;
  v_is_locked BOOLEAN;
  v_locked_until TIMESTAMPTZ;
BEGIN
  INSERT INTO vitalfusion_scan_lockouts (user_id, device_id, failed_attempts, last_failed_attempt_at, failure_reasons)
  VALUES (p_user_id, p_device_id, 1, NOW(), ARRAY[p_failure_reason])
  ON CONFLICT (user_id, device_id) DO UPDATE SET
    failed_attempts = vitalfusion_scan_lockouts.failed_attempts + 1,
    last_failed_attempt_at = NOW(),
    failure_reasons = array_append(vitalfusion_scan_lockouts.failure_reasons, p_failure_reason),
    updated_at = NOW()
  RETURNING vitalfusion_scan_lockouts.failed_attempts, vitalfusion_scan_lockouts.is_locked INTO v_current_attempts, v_is_locked;
  
  IF v_current_attempts >= v_lockout_threshold AND NOT v_is_locked THEN
    v_locked_until := NOW() + v_lockout_duration;
    UPDATE vitalfusion_scan_lockouts
    SET is_locked = TRUE, locked_at = NOW(), locked_until = v_locked_until, updated_at = NOW()
    WHERE user_id = p_user_id AND device_id = p_device_id;
    v_is_locked := TRUE;
  END IF;
  
  RETURN QUERY
  SELECT sl.is_locked, sl.failed_attempts, sl.locked_until
  FROM vitalfusion_scan_lockouts sl
  WHERE sl.user_id = p_user_id AND sl.device_id = p_device_id;
END;
$$;

-- Function: Check scan lockout status
CREATE OR REPLACE FUNCTION public.check_scan_lockout(
  p_user_id UUID,
  p_device_id TEXT
)
RETURNS TABLE(
  is_locked BOOLEAN,
  failed_attempts INTEGER,
  locked_until TIMESTAMPTZ,
  remaining_seconds INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE vitalfusion_scan_lockouts
  SET is_locked = FALSE, failed_attempts = 0, failure_reasons = '{}', locked_at = NULL, locked_until = NULL, updated_at = NOW()
  WHERE user_id = p_user_id AND device_id = p_device_id AND is_locked = TRUE AND locked_until < NOW();
  
  RETURN QUERY
  SELECT 
    COALESCE(sl.is_locked, FALSE),
    COALESCE(sl.failed_attempts, 0),
    sl.locked_until,
    CASE WHEN sl.locked_until IS NOT NULL AND sl.locked_until > NOW() 
      THEN EXTRACT(EPOCH FROM (sl.locked_until - NOW()))::INTEGER ELSE 0 END
  FROM vitalfusion_scan_lockouts sl
  WHERE sl.user_id = p_user_id AND sl.device_id = p_device_id;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, 0, NULL::TIMESTAMPTZ, 0;
  END IF;
END;
$$;

-- Function: Clear scan lockout
CREATE OR REPLACE FUNCTION public.clear_scan_lockout(
  p_user_id UUID,
  p_device_id TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE vitalfusion_scan_lockouts
  SET is_locked = FALSE, failed_attempts = 0, failure_reasons = '{}', locked_at = NULL, locked_until = NULL, updated_at = NOW()
  WHERE user_id = p_user_id AND device_id = p_device_id;
  RETURN FOUND;
END;
$$;

-- Indexes for performance
CREATE INDEX idx_vf_dev_profiles_user ON public.vitalfusion_dev_profiles(user_id);
CREATE INDEX idx_vf_dev_calibrations_user ON public.vitalfusion_dev_calibrations(user_id);
CREATE INDEX idx_vf_dev_calibrations_param ON public.vitalfusion_dev_calibrations(user_id, parameter);
CREATE INDEX idx_vf_dev_results_user ON public.vitalfusion_dev_results(user_id);
CREATE INDEX idx_vf_dev_results_timestamp ON public.vitalfusion_dev_results(user_id, scan_timestamp DESC);
CREATE INDEX idx_vf_lockouts_user_device ON public.vitalfusion_scan_lockouts(user_id, device_id);
CREATE INDEX idx_vf_caregiver_auth ON public.vitalfusion_caregiver_authorizations(caregiver_id, patient_id);