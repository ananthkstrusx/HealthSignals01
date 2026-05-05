-- ============================================================================
-- AI Biomarkers (Multiple Scans) - Database Schema
-- ============================================================================

-- Table: scan_participants
-- Stores onboarded individuals under a user login
CREATE TABLE IF NOT EXISTS public.scan_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL, -- Owner of this participant profile
  profile_id TEXT NOT NULL UNIQUE, -- Human-readable unique ID (e.g., FCS-2024-001)
  
  -- Demographics from Aadhar or manual entry
  full_name TEXT NOT NULL,
  date_of_birth DATE,
  gender TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  pin_code TEXT,
  
  -- Anthropometry (optional AI-based or manual)
  height_cm NUMERIC(5,2),
  weight_kg NUMERIC(5,2),
  bmi NUMERIC(4,2),
  
  -- Aadhar data (if scanned)
  aadhar_number_encrypted TEXT, -- Store encrypted, never plaintext
  aadhar_scan_method TEXT CHECK (aadhar_scan_method IN ('ocr', 'manual', 'none')),
  
  -- Metadata
  onboarded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_scan_date TIMESTAMP WITH TIME ZONE,
  scan_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Indexes for scan_participants
CREATE INDEX idx_scan_participants_user_id ON public.scan_participants(user_id);
CREATE INDEX idx_scan_participants_profile_id ON public.scan_participants(profile_id);
CREATE INDEX idx_scan_participants_status ON public.scan_participants(status);

-- Table: participant_scans
-- Links participants to their AI biomarker scan results
CREATE TABLE IF NOT EXISTS public.participant_scans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  scan_id TEXT NOT NULL UNIQUE, -- Human-readable unique scan ID (e.g., SCN-2024-001)
  
  participant_id UUID NOT NULL REFERENCES public.scan_participants(id) ON DELETE CASCADE,
  biomarker_reading_id UUID NOT NULL REFERENCES public.ai_biomarker_readings(id) ON DELETE CASCADE,
  
  -- Scan metadata
  scan_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  scan_duration_seconds INTEGER NOT NULL DEFAULT 60,
  signal_quality_score NUMERIC(3,2), -- 0.00 to 1.00
  retry_count INTEGER NOT NULL DEFAULT 0,
  
  -- Device and environmental metadata
  device_id TEXT,
  lighting_score NUMERIC(3,2),
  motion_stability_score NUMERIC(3,2),
  
  -- Scan status
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('in_progress', 'completed', 'failed', 'invalid')),
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Indexes for participant_scans
CREATE INDEX idx_participant_scans_participant_id ON public.participant_scans(participant_id);
CREATE INDEX idx_participant_scans_biomarker_reading_id ON public.participant_scans(biomarker_reading_id);
CREATE INDEX idx_participant_scans_scan_date ON public.participant_scans(scan_date DESC);
CREATE INDEX idx_participant_scans_status ON public.participant_scans(status);

-- Table: cloud_sync_logs
-- Tracks cloud sync operations for scan data
CREATE TABLE IF NOT EXISTS public.cloud_sync_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  
  participant_scan_id UUID NOT NULL REFERENCES public.participant_scans(id) ON DELETE CASCADE,
  
  -- Sync destinations
  sync_destination TEXT NOT NULL CHECK (sync_destination IN ('supabase_storage', 'external_api', 'both')),
  
  -- Supabase Storage sync
  storage_bucket TEXT,
  storage_path TEXT,
  storage_url TEXT,
  storage_sync_status TEXT CHECK (storage_sync_status IN ('pending', 'in_progress', 'success', 'failed')),
  storage_sync_error TEXT,
  storage_synced_at TIMESTAMP WITH TIME ZONE,
  
  -- External API sync
  external_api_endpoint TEXT,
  external_api_response TEXT,
  external_sync_status TEXT CHECK (external_sync_status IN ('pending', 'in_progress', 'success', 'failed')),
  external_sync_error TEXT,
  external_synced_at TIMESTAMP WITH TIME ZONE,
  
  -- Versioning
  sync_version INTEGER NOT NULL DEFAULT 1,
  data_snapshot JSONB, -- Full scan data at time of sync
  
  -- Retry tracking
  retry_count INTEGER NOT NULL DEFAULT 0,
  max_retries INTEGER NOT NULL DEFAULT 3,
  next_retry_at TIMESTAMP WITH TIME ZONE,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Indexes for cloud_sync_logs
CREATE INDEX idx_cloud_sync_logs_participant_scan_id ON public.cloud_sync_logs(participant_scan_id);
CREATE INDEX idx_cloud_sync_logs_storage_sync_status ON public.cloud_sync_logs(storage_sync_status);
CREATE INDEX idx_cloud_sync_logs_external_sync_status ON public.cloud_sync_logs(external_sync_status);
CREATE INDEX idx_cloud_sync_logs_created_at ON public.cloud_sync_logs(created_at DESC);

-- ============================================================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE public.scan_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participant_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloud_sync_logs ENABLE ROW LEVEL SECURITY;

-- scan_participants policies
CREATE POLICY "Users can view their own participants"
  ON public.scan_participants FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Super users can view all participants"
  ON public.scan_participants FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'super_user'
    )
  );

CREATE POLICY "Users can create their own participants"
  ON public.scan_participants FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own participants"
  ON public.scan_participants FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own participants"
  ON public.scan_participants FOR DELETE
  USING (auth.uid() = user_id);

-- participant_scans policies
CREATE POLICY "Users can view scans for their participants"
  ON public.participant_scans FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.scan_participants
      WHERE scan_participants.id = participant_scans.participant_id
      AND scan_participants.user_id = auth.uid()
    )
  );

CREATE POLICY "Super users can view all scans"
  ON public.participant_scans FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'super_user'
    )
  );

CREATE POLICY "Users can create scans for their participants"
  ON public.participant_scans FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.scan_participants
      WHERE scan_participants.id = participant_scans.participant_id
      AND scan_participants.user_id = auth.uid()
    )
  );

CREATE POLICY "Super users can create all scans"
  ON public.participant_scans FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'super_user'
    )
  );

-- cloud_sync_logs policies (super_user only)
CREATE POLICY "Super users can view all sync logs"
  ON public.cloud_sync_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'super_user'
    )
  );

CREATE POLICY "Super users can create sync logs"
  ON public.cloud_sync_logs FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'super_user'
    )
  );

CREATE POLICY "Super users can update sync logs"
  ON public.cloud_sync_logs FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'super_user'
    )
  );

-- ============================================================================
-- TRIGGERS & FUNCTIONS
-- ============================================================================

-- Function: Generate unique Profile ID
CREATE OR REPLACE FUNCTION public.generate_profile_id()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  new_id TEXT;
  id_exists BOOLEAN;
BEGIN
  LOOP
    -- Generate profile ID: FCS-YYYY-NNNNN
    new_id := 'FCS-' || 
              EXTRACT(YEAR FROM now())::TEXT || '-' || 
              LPAD(FLOOR(RANDOM() * 99999)::TEXT, 5, '0');
    
    -- Check if ID exists
    SELECT EXISTS(SELECT 1 FROM public.scan_participants WHERE profile_id = new_id) INTO id_exists;
    
    EXIT WHEN NOT id_exists;
  END LOOP;
  
  RETURN new_id;
END;
$$;

-- Function: Generate unique Scan ID
CREATE OR REPLACE FUNCTION public.generate_scan_id()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  new_id TEXT;
  id_exists BOOLEAN;
BEGIN
  LOOP
    -- Generate scan ID: SCN-YYYY-NNNNN
    new_id := 'SCN-' || 
              EXTRACT(YEAR FROM now())::TEXT || '-' || 
              LPAD(FLOOR(RANDOM() * 99999)::TEXT, 5, '0');
    
    -- Check if ID exists
    SELECT EXISTS(SELECT 1 FROM public.participant_scans WHERE scan_id = new_id) INTO id_exists;
    
    EXIT WHEN NOT id_exists;
  END LOOP;
  
  RETURN new_id;
END;
$$;

-- Trigger: Auto-generate profile_id if not provided
CREATE OR REPLACE FUNCTION public.set_profile_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.profile_id IS NULL OR NEW.profile_id = '' THEN
    NEW.profile_id := public.generate_profile_id();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_set_profile_id
BEFORE INSERT ON public.scan_participants
FOR EACH ROW
EXECUTE FUNCTION public.set_profile_id();

-- Trigger: Auto-generate scan_id if not provided
CREATE OR REPLACE FUNCTION public.set_scan_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.scan_id IS NULL OR NEW.scan_id = '' THEN
    NEW.scan_id := public.generate_scan_id();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_set_scan_id
BEFORE INSERT ON public.participant_scans
FOR EACH ROW
EXECUTE FUNCTION public.set_scan_id();

-- Trigger: Update participant scan count and last_scan_date
CREATE OR REPLACE FUNCTION public.update_participant_scan_metadata()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.scan_participants
    SET 
      scan_count = scan_count + 1,
      last_scan_date = NEW.scan_date,
      updated_at = now()
    WHERE id = NEW.participant_id;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_participant_scan_metadata
AFTER INSERT ON public.participant_scans
FOR EACH ROW
EXECUTE FUNCTION public.update_participant_scan_metadata();

-- Trigger: Auto-calculate BMI
CREATE OR REPLACE FUNCTION public.calculate_bmi()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.height_cm IS NOT NULL AND NEW.weight_kg IS NOT NULL AND NEW.height_cm > 0 THEN
    NEW.bmi := ROUND((NEW.weight_kg / ((NEW.height_cm / 100.0) ^ 2))::NUMERIC, 2);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_calculate_bmi
BEFORE INSERT OR UPDATE ON public.scan_participants
FOR EACH ROW
EXECUTE FUNCTION public.calculate_bmi();

-- Trigger: Update updated_at timestamps
CREATE OR REPLACE FUNCTION public.update_multi_scan_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_scan_participants_timestamp
BEFORE UPDATE ON public.scan_participants
FOR EACH ROW
EXECUTE FUNCTION public.update_multi_scan_updated_at();

CREATE TRIGGER trigger_update_participant_scans_timestamp
BEFORE UPDATE ON public.participant_scans
FOR EACH ROW
EXECUTE FUNCTION public.update_multi_scan_updated_at();

CREATE TRIGGER trigger_update_cloud_sync_logs_timestamp
BEFORE UPDATE ON public.cloud_sync_logs
FOR EACH ROW
EXECUTE FUNCTION public.update_multi_scan_updated_at();

-- ============================================================================
-- STORAGE BUCKET FOR CLOUD SYNC
-- ============================================================================

-- Create storage bucket for scan exports (if not exists)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'participant-scan-exports',
  'participant-scan-exports',
  false,
  10485760, -- 10MB limit
  ARRAY['application/json', 'text/plain']
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for participant-scan-exports bucket
CREATE POLICY "Super users can upload scan exports"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'participant-scan-exports' AND
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_user'
  )
);

CREATE POLICY "Super users can view scan exports"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'participant-scan-exports' AND
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_user'
  )
);

CREATE POLICY "Super users can delete scan exports"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'participant-scan-exports' AND
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'super_user'
  )
);