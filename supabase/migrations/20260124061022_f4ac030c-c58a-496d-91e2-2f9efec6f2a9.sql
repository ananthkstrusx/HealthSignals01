-- =====================================================
-- AcuVital One: RBAC, Consent & Compliance System
-- HIPAA/PDPA Compliant Access Control
-- =====================================================

-- 1. AcuVital-Specific Granular Consent Table
CREATE TABLE public.acuvital_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL,
  grantee_id UUID NOT NULL,
  grantee_role TEXT NOT NULL,
  
  -- Consent scope
  consent_type TEXT NOT NULL DEFAULT 'read_only' CHECK (consent_type IN ('read_only', 'read_annotate', 'full_access')),
  vital_categories TEXT[] DEFAULT ARRAY['vitals', 'metabolic', 'electrolytes', 'renal', 'neuro', 'respiratory'],
  specific_metrics TEXT[], -- NULL = all metrics in category
  
  -- Time-bound access
  expires_at TIMESTAMPTZ,
  auto_renew BOOLEAN DEFAULT false,
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  granted_at TIMESTAMPTZ DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  revoked_reason TEXT,
  
  -- Organization context (for tenant isolation)
  organization_id UUID,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT unique_acuvital_consent UNIQUE (patient_id, grantee_id)
);

-- 2. Immutable Access Audit Log
CREATE TABLE public.acuvital_access_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Who accessed
  accessor_id UUID NOT NULL,
  accessor_role TEXT NOT NULL,
  
  -- Whose data
  patient_id UUID NOT NULL,
  
  -- What was accessed
  action TEXT NOT NULL CHECK (action IN ('view_vitals', 'annotate', 'export', 'denied', 'emergency_access', 'consent_grant', 'consent_revoke')),
  resource_type TEXT NOT NULL CHECK (resource_type IN ('scan', 'output', 'trend', 'calibration', 'consent', 'all')),
  resource_id UUID,
  vital_categories TEXT[],
  specific_metrics TEXT[],
  
  -- Access context
  consent_id UUID REFERENCES public.acuvital_consents(id),
  access_granted BOOLEAN NOT NULL,
  denial_reason TEXT,
  
  -- Emergency/break-glass
  is_emergency_access BOOLEAN DEFAULT false,
  emergency_justification TEXT,
  emergency_reviewed BOOLEAN DEFAULT false,
  emergency_reviewed_by UUID,
  emergency_reviewed_at TIMESTAMPTZ,
  
  -- Metadata
  ip_address TEXT,
  user_agent TEXT,
  session_id TEXT
);

-- 3. Emergency Access Requests
CREATE TABLE public.acuvital_emergency_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requestor_id UUID NOT NULL,
  requestor_role TEXT NOT NULL,
  patient_id UUID NOT NULL,
  
  justification TEXT NOT NULL,
  access_scope TEXT[] NOT NULL,
  duration_minutes INTEGER DEFAULT 60,
  
  -- Status
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'expired', 'reviewed', 'flagged')),
  granted_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  
  -- Review
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  
  -- Notifications
  patient_notified BOOLEAN DEFAULT false,
  patient_notified_at TIMESTAMPTZ,
  
  organization_id UUID,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Consent Requests (pending requests from clinicians)
CREATE TABLE public.acuvital_consent_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requestor_id UUID NOT NULL,
  requestor_role TEXT NOT NULL,
  patient_id UUID NOT NULL,
  
  -- Requested scope
  requested_consent_type TEXT NOT NULL DEFAULT 'read_only',
  requested_categories TEXT[] DEFAULT ARRAY['vitals'],
  requested_duration TEXT DEFAULT '7d', -- '24h', '7d', '30d', 'ongoing'
  request_reason TEXT,
  
  -- Status
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied', 'expired')),
  responded_at TIMESTAMPTZ,
  response_notes TEXT,
  
  -- If approved, link to created consent
  resulting_consent_id UUID REFERENCES public.acuvital_consents(id),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '7 days'
);

-- 5. Organization Emergency Access Configuration
CREATE TABLE public.acuvital_org_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL UNIQUE,
  
  -- Emergency access settings
  emergency_access_enabled BOOLEAN DEFAULT true,
  emergency_default_duration_minutes INTEGER DEFAULT 60,
  emergency_max_duration_minutes INTEGER DEFAULT 240,
  emergency_require_review BOOLEAN DEFAULT true,
  
  -- Nurse configuration
  nurse_can_annotate BOOLEAN DEFAULT true,
  nurse_excluded_metrics TEXT[],
  
  -- Notification settings
  notify_patient_on_access BOOLEAN DEFAULT false,
  notify_patient_on_emergency BOOLEAN DEFAULT true,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- Row Level Security Policies
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.acuvital_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acuvital_access_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acuvital_emergency_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acuvital_consent_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acuvital_org_config ENABLE ROW LEVEL SECURITY;

-- Consent Policies
CREATE POLICY "patients_manage_own_consents" ON public.acuvital_consents
  FOR ALL TO authenticated
  USING (auth.uid() = patient_id);

CREATE POLICY "grantees_view_received_consents" ON public.acuvital_consents
  FOR SELECT TO authenticated
  USING (auth.uid() = grantee_id AND is_active = true);

-- Audit Log Policies (immutable - no update/delete)
CREATE POLICY "patients_view_own_audit" ON public.acuvital_access_audit
  FOR SELECT TO authenticated
  USING (auth.uid() = patient_id);

CREATE POLICY "accessors_view_own_audit" ON public.acuvital_access_audit
  FOR SELECT TO authenticated
  USING (auth.uid() = accessor_id);

CREATE POLICY "insert_audit_logs" ON public.acuvital_access_audit
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- Emergency Access Policies
CREATE POLICY "requestors_manage_own_emergency" ON public.acuvital_emergency_access
  FOR ALL TO authenticated
  USING (auth.uid() = requestor_id);

CREATE POLICY "patients_view_emergency_access" ON public.acuvital_emergency_access
  FOR SELECT TO authenticated
  USING (auth.uid() = patient_id);

-- Consent Request Policies
CREATE POLICY "requestors_manage_own_requests" ON public.acuvital_consent_requests
  FOR ALL TO authenticated
  USING (auth.uid() = requestor_id);

CREATE POLICY "patients_manage_consent_requests" ON public.acuvital_consent_requests
  FOR ALL TO authenticated
  USING (auth.uid() = patient_id);

-- Org Config Policies (org admins only - using TEXT role check)
CREATE POLICY "org_admins_manage_config" ON public.acuvital_org_config
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.role::text IN ('org_admin', 'super_user')
    )
  );

-- =====================================================
-- Indexes for performance
-- =====================================================

CREATE INDEX idx_acuvital_consents_patient ON public.acuvital_consents(patient_id);
CREATE INDEX idx_acuvital_consents_grantee ON public.acuvital_consents(grantee_id);
CREATE INDEX idx_acuvital_consents_active ON public.acuvital_consents(is_active, expires_at);

CREATE INDEX idx_acuvital_audit_patient ON public.acuvital_access_audit(patient_id);
CREATE INDEX idx_acuvital_audit_accessor ON public.acuvital_access_audit(accessor_id);
CREATE INDEX idx_acuvital_audit_timestamp ON public.acuvital_access_audit(timestamp DESC);

CREATE INDEX idx_acuvital_emergency_patient ON public.acuvital_emergency_access(patient_id);
CREATE INDEX idx_acuvital_emergency_active ON public.acuvital_emergency_access(status, expires_at);

CREATE INDEX idx_acuvital_consent_requests_patient ON public.acuvital_consent_requests(patient_id);
CREATE INDEX idx_acuvital_consent_requests_status ON public.acuvital_consent_requests(status);

-- =====================================================
-- Auto-expire function for consents and emergency access
-- =====================================================

CREATE OR REPLACE FUNCTION public.expire_acuvital_access()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Expire consents
  UPDATE public.acuvital_consents
  SET is_active = false, revoked_at = NOW(), revoked_reason = 'auto_expired'
  WHERE is_active = true 
  AND expires_at IS NOT NULL 
  AND expires_at < NOW();
  
  -- Expire emergency access
  UPDATE public.acuvital_emergency_access
  SET status = 'expired'
  WHERE status = 'active' 
  AND expires_at < NOW();
  
  -- Expire consent requests
  UPDATE public.acuvital_consent_requests
  SET status = 'expired'
  WHERE status = 'pending'
  AND expires_at < NOW();
END;
$$;