-- Organization Licenses Table (for offline and subscription management)
CREATE TABLE public.organization_licenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  license_key TEXT UNIQUE NOT NULL,
  license_type TEXT NOT NULL CHECK (license_type IN ('offline_perpetual', 'offline_term', 'runtime_subscription')),
  deployment_mode TEXT NOT NULL CHECK (deployment_mode IN ('offline', 'online', 'hybrid')),
  security_profile TEXT NOT NULL CHECK (security_profile IN ('standard', 'hipaa', 'pdpa_malaysia', 'air_gapped')),
  enabled_modules TEXT[] NOT NULL DEFAULT '{}',
  max_users INTEGER DEFAULT 100,
  max_concurrent_scans INTEGER DEFAULT 10,
  hardware_bindings TEXT[],
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  valid_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  valid_until TIMESTAMPTZ NOT NULL,
  grace_period_days INTEGER DEFAULT 14,
  last_validated TIMESTAMPTZ,
  validation_count INTEGER DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Runtime Keys Table (for online/API deployments)
CREATE TABLE public.runtime_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  key_hash TEXT UNIQUE NOT NULL,
  key_prefix TEXT NOT NULL,
  key_name TEXT,
  environment TEXT NOT NULL CHECK (environment IN ('production', 'staging', 'development')),
  permissions TEXT[] NOT NULL DEFAULT '{}',
  rate_limit_per_minute INTEGER DEFAULT 100,
  daily_quota INTEGER DEFAULT 10000,
  monthly_quota INTEGER DEFAULT 300000,
  current_usage JSONB DEFAULT '{"daily": 0, "monthly": 0, "last_reset": null}',
  last_used TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  revoked_reason TEXT,
  ip_whitelist TEXT[],
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- License Audit Log Table (for compliance)
CREATE TABLE public.license_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id),
  license_id UUID REFERENCES public.organization_licenses(id) ON DELETE SET NULL,
  runtime_key_id UUID REFERENCES public.runtime_keys(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id),
  event_type TEXT NOT NULL CHECK (event_type IN (
    'license_validated', 'license_expired', 'license_renewed', 'license_activated',
    'key_created', 'key_revoked', 'key_rotated', 'key_rate_limited',
    'offline_sync', 'compliance_check', 'hardware_mismatch', 'clock_drift_detected',
    'grace_period_entered', 'grace_period_expired', 'module_access_denied'
  )),
  event_details JSONB NOT NULL DEFAULT '{}',
  ip_address INET,
  user_agent TEXT,
  device_fingerprint TEXT,
  severity TEXT DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_org_licenses_org_id ON public.organization_licenses(organization_id);
CREATE INDEX idx_org_licenses_active ON public.organization_licenses(is_active, valid_until);
CREATE INDEX idx_runtime_keys_org_id ON public.runtime_keys(organization_id);
CREATE INDEX idx_runtime_keys_hash ON public.runtime_keys(key_hash);
CREATE INDEX idx_runtime_keys_active ON public.runtime_keys(revoked_at) WHERE revoked_at IS NULL;
CREATE INDEX idx_license_audit_org_id ON public.license_audit_log(organization_id);
CREATE INDEX idx_license_audit_created ON public.license_audit_log(created_at DESC);
CREATE INDEX idx_license_audit_event_type ON public.license_audit_log(event_type);

-- Enable RLS
ALTER TABLE public.organization_licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.runtime_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.license_audit_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies for organization_licenses (using user's profile organization_id)
CREATE POLICY "Users can view their organization licenses"
  ON public.organization_licenses FOR SELECT
  USING (
    organization_id IN (SELECT organization_id FROM public.profiles WHERE id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_user')
  );

CREATE POLICY "Super users can manage all licenses"
  ON public.organization_licenses FOR ALL
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_user'));

-- RLS Policies for runtime_keys
CREATE POLICY "Users can view their organization runtime keys"
  ON public.runtime_keys FOR SELECT
  USING (
    organization_id IN (SELECT organization_id FROM public.profiles WHERE id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_user')
  );

CREATE POLICY "Super users can manage all runtime keys"
  ON public.runtime_keys FOR ALL
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_user'));

-- RLS Policies for license_audit_log
CREATE POLICY "Users can view their organization audit logs"
  ON public.license_audit_log FOR SELECT
  USING (
    organization_id IN (SELECT organization_id FROM public.profiles WHERE id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_user')
  );

CREATE POLICY "System can insert audit logs"
  ON public.license_audit_log FOR INSERT
  WITH CHECK (true);

-- Updated at trigger
CREATE TRIGGER update_organization_licenses_updated_at
  BEFORE UPDATE ON public.organization_licenses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_runtime_keys_updated_at
  BEFORE UPDATE ON public.runtime_keys
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();