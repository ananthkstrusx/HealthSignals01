-- PDPA Phase 1 Compliance: Database Schema Changes
-- Adds tables and columns for privacy policy compliance, data deletion, and export

-- 1. Add PHI local storage consent tracking to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS phi_local_storage_consent BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS phi_storage_consent_date TIMESTAMPTZ;

-- 2. Create data deletion requests table
CREATE TABLE IF NOT EXISTS public.data_deletion_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  request_date TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  scheduled_deletion_date TIMESTAMPTZ NOT NULL,
  status TEXT CHECK (status IN ('pending', 'processing', 'completed', 'cancelled')) DEFAULT 'pending',
  deletion_scope JSONB DEFAULT '{}'::JSONB, -- What data categories to delete
  cancellation_reason TEXT,
  cancelled_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on data_deletion_requests
ALTER TABLE public.data_deletion_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view their own deletion requests
CREATE POLICY "Users can view own deletion requests" ON public.data_deletion_requests
  FOR SELECT
  USING (auth.uid() = user_id);

-- RLS Policy: Users can create their own deletion requests
CREATE POLICY "Users can create own deletion requests" ON public.data_deletion_requests
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- RLS Policy: Users can cancel their own pending deletion requests
CREATE POLICY "Users can cancel own deletion requests" ON public.data_deletion_requests
  FOR UPDATE
  USING (auth.uid() = user_id AND status = 'pending')
  WITH CHECK (auth.uid() = user_id AND status = 'pending');

-- RLS Policy: Admins can view and manage all deletion requests
CREATE POLICY "Admins can manage all deletion requests" ON public.data_deletion_requests
  FOR ALL
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());

-- 3. Create data export requests tracking table (for audit trail)
CREATE TABLE IF NOT EXISTS public.data_export_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  request_date TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  export_format TEXT CHECK (export_format IN ('json', 'csv', 'pdf')) NOT NULL,
  status TEXT CHECK (status IN ('pending', 'processing', 'completed', 'failed')) DEFAULT 'pending',
  file_size_bytes BIGINT,
  download_url TEXT,
  download_expires_at TIMESTAMPTZ,
  error_message TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on data_export_requests
ALTER TABLE public.data_export_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view their own export requests
CREATE POLICY "Users can view own export requests" ON public.data_export_requests
  FOR SELECT
  USING (auth.uid() = user_id);

-- RLS Policy: Admins can view all export requests
CREATE POLICY "Admins can view all export requests" ON public.data_export_requests
  FOR SELECT
  USING (public.is_admin_or_super_user());

-- 4. Create privacy policy acceptance tracking table
CREATE TABLE IF NOT EXISTS public.privacy_policy_acceptance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  policy_version TEXT NOT NULL,
  accepted_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  acceptance_method TEXT CHECK (acceptance_method IN ('signup', 'explicit', 'update_prompt')) NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on privacy_policy_acceptance
ALTER TABLE public.privacy_policy_acceptance ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view their own privacy policy acceptances
CREATE POLICY "Users can view own policy acceptances" ON public.privacy_policy_acceptance
  FOR SELECT
  USING (auth.uid() = user_id);

-- RLS Policy: Admins can view all policy acceptances
CREATE POLICY "Admins can view all policy acceptances" ON public.privacy_policy_acceptance
  FOR SELECT
  USING (public.is_admin_or_super_user());

-- 5. Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_data_deletion_requests_user_id 
  ON public.data_deletion_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_data_deletion_requests_status 
  ON public.data_deletion_requests(status);
CREATE INDEX IF NOT EXISTS idx_data_deletion_requests_scheduled_date 
  ON public.data_deletion_requests(scheduled_deletion_date);

CREATE INDEX IF NOT EXISTS idx_data_export_requests_user_id 
  ON public.data_export_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_data_export_requests_status 
  ON public.data_export_requests(status);

CREATE INDEX IF NOT EXISTS idx_privacy_policy_acceptance_user_id 
  ON public.privacy_policy_acceptance(user_id);

-- 6. Function to automatically mark old deletion requests as expired
CREATE OR REPLACE FUNCTION public.process_scheduled_deletions()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  processed_count INTEGER;
BEGIN
  -- Update deletion requests that have passed their scheduled date
  UPDATE public.data_deletion_requests
  SET status = 'processing'
  WHERE status = 'pending'
    AND scheduled_deletion_date <= NOW();
  
  GET DIAGNOSTICS processed_count = ROW_COUNT;
  
  RETURN processed_count;
END;
$$;

-- 7. Function to clean up expired export download URLs
CREATE OR REPLACE FUNCTION public.cleanup_expired_export_urls()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  cleaned_count INTEGER;
BEGIN
  -- Clear expired download URLs
  UPDATE public.data_export_requests
  SET download_url = NULL
  WHERE download_url IS NOT NULL
    AND download_expires_at < NOW();
  
  GET DIAGNOSTICS cleaned_count = ROW_COUNT;
  
  RETURN cleaned_count;
END;
$$;

-- 8. Add updated_at trigger for data_deletion_requests
CREATE OR REPLACE FUNCTION public.update_data_deletion_requests_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_data_deletion_requests_updated_at
  BEFORE UPDATE ON public.data_deletion_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_data_deletion_requests_updated_at();

-- 9. Comments for documentation
COMMENT ON TABLE public.data_deletion_requests IS 'PDPA Compliance: Tracks user requests to delete their personal data (Right to Erasure)';
COMMENT ON TABLE public.data_export_requests IS 'PDPA Compliance: Audit trail for data portability requests (Right to Data Portability)';
COMMENT ON TABLE public.privacy_policy_acceptance IS 'PDPA Compliance: Tracks user acceptance of privacy policy versions';
COMMENT ON COLUMN public.profiles.phi_local_storage_consent IS 'PDPA Compliance: User consent for storing PHI in browser localStorage';
