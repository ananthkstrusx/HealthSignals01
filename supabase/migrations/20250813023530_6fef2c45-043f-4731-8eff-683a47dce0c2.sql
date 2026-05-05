
-- 1) Helper types (safe id enums)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'population_identifier_type') THEN
    CREATE TYPE public.population_identifier_type AS ENUM ('ABHA', 'Aadhaar', 'Other');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'alert_severity') THEN
    CREATE TYPE public.alert_severity AS ENUM ('low', 'medium', 'high', 'critical');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'alert_status') THEN
    CREATE TYPE public.alert_status AS ENUM ('open', 'acknowledged', 'resolved');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'distribution_target_type') THEN
    CREATE TYPE public.distribution_target_type AS ENUM ('regional_hq', 'phc', 'other');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'distribution_status') THEN
    CREATE TYPE public.distribution_status AS ENUM ('pending', 'sent', 'delivered', 'failed');
  END IF;
END$$;

-- 2) Access helper functions
-- Check an org's industry is allowed for population health
CREATE OR REPLACE FUNCTION public.is_allowed_population_industry(p_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organizations o
    WHERE o.id = p_org_id
      AND (
        lower(coalesce(o.industry, '')) IN (
          'government', 'govt', 'ngo', 'non-profit', 'non profit', 'ngo / non profit', 'nonprofit'
        )
        OR o.industry ILIKE '%government%'
        OR o.industry ILIKE '%ngo%'
        OR o.industry ILIKE '%non%profit%'
      )
  );
$$;

-- Is current user an admin (already present in project but safe to reuse)
-- uses existing public.is_admin_or_super_user()

-- Get current user's organization (already present in project):
-- public.get_user_organization(p_user_id uuid) RETURNS uuid

-- Check user belongs to org or is admin
CREATE OR REPLACE FUNCTION public.user_in_org_or_admin(p_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_admin_or_super_user()
    OR (
      EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.organization_id = p_org_id
      )
    );
$$;

-- Main guard: can the current user access population health for this org?
CREATE OR REPLACE FUNCTION public.can_access_population_health(p_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.user_in_org_or_admin(p_org_id) AND public.is_allowed_population_industry(p_org_id);
$$;

-- 3) Core tables

-- Patients
CREATE TABLE IF NOT EXISTS public.population_health_patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  identifier_type public.population_identifier_type NOT NULL DEFAULT 'ABHA',
  identifier_encrypted bytea NOT NULL,                 -- encrypted ABHA/Aadhaar (encrypted in edge function)
  identifier_hash text NOT NULL UNIQUE,                 -- sha256(standardized id) for dedup/lookup
  name text NOT NULL,
  age integer,
  gender text,
  phone text,
  -- Address fields (also keep structured fields for fast filters)
  address jsonb NOT NULL DEFAULT '{}'::jsonb,
  state text,
  district text,
  city text,
  pincode text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_php_patients_org ON public.population_health_patients(organization_id);
CREATE INDEX IF NOT EXISTS idx_php_patients_state ON public.population_health_patients(state);
CREATE INDEX IF NOT EXISTS idx_php_patients_district ON public.population_health_patients(district);
CREATE INDEX IF NOT EXISTS idx_php_patients_addr_gin ON public.population_health_patients USING GIN(address);

-- Scans (links to existing ai_biomarker_readings / ai_cognitive_assessments)
CREATE TABLE IF NOT EXISTS public.population_health_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES public.population_health_patients(id) ON DELETE CASCADE,
  scan_date timestamptz NOT NULL DEFAULT now(),
  -- location
  location jsonb NOT NULL DEFAULT '{}'::jsonb,
  center_id text,
  region_state text,
  region_district text,
  -- links into existing modules (reuse, do not rebuild)
  ai_biomarker_reading_id uuid REFERENCES public.ai_biomarker_readings(id) ON DELETE SET NULL,
  ai_cognitive_assessment_id uuid REFERENCES public.ai_cognitive_assessments(id) ON DELETE SET NULL,
  -- denormalized key metrics for analytics/alerting
  hb numeric,
  hba1c numeric,
  total_cholesterol numeric,
  bilirubin numeric,
  systolic_bp integer,
  diastolic_bp integer,
  heart_rate integer,
  spo2 integer,
  severity text NOT NULL DEFAULT 'normal',
  flags jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ph_scans_org ON public.population_health_scans(organization_id);
CREATE INDEX IF NOT EXISTS idx_ph_scans_patient ON public.population_health_scans(patient_id);
CREATE INDEX IF NOT EXISTS idx_ph_scans_date ON public.population_health_scans(scan_date DESC);
CREATE INDEX IF NOT EXISTS idx_ph_scans_region ON public.population_health_scans(region_state, region_district);

-- Alerts (outliers / follow-up flags)
CREATE TABLE IF NOT EXISTS public.population_health_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES public.population_health_patients(id) ON DELETE CASCADE,
  scan_id uuid REFERENCES public.population_health_scans(id) ON DELETE SET NULL,
  biomarker text NOT NULL,
  severity public.alert_severity NOT NULL,
  message text,
  threshold_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  status public.alert_status NOT NULL DEFAULT 'open',
  notified_entities jsonb NOT NULL DEFAULT '[]'::jsonb,  -- e.g. ["regional_hq","phc"]
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ph_alerts_org ON public.population_health_alerts(organization_id);
CREATE INDEX IF NOT EXISTS idx_ph_alerts_patient ON public.population_health_alerts(patient_id);
CREATE INDEX IF NOT EXISTS idx_ph_alerts_scan ON public.population_health_alerts(scan_id);
CREATE INDEX IF NOT EXISTS idx_ph_alerts_severity ON public.population_health_alerts(severity);

-- Distribution queue (records designated to be sent to regional HQ / PHCs)
CREATE TABLE IF NOT EXISTS public.population_health_distribution (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id uuid NOT NULL REFERENCES public.population_health_scans(id) ON DELETE CASCADE,
  source_org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  target_org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  target_type public.distribution_target_type NOT NULL,
  status public.distribution_status NOT NULL DEFAULT 'pending',
  sent_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ph_dist_target ON public.population_health_distribution(target_org_id, status);
CREATE INDEX IF NOT EXISTS idx_ph_dist_source ON public.population_health_distribution(source_org_id);

-- 4) Updated-at triggers
CREATE TRIGGER trg_php_patients_updated
BEFORE UPDATE ON public.population_health_patients
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_ph_scans_updated
BEFORE UPDATE ON public.population_health_scans
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_ph_alerts_updated
BEFORE UPDATE ON public.population_health_alerts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_ph_dist_updated
BEFORE UPDATE ON public.population_health_distribution
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 5) RLS policies
ALTER TABLE public.population_health_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.population_health_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.population_health_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.population_health_distribution ENABLE ROW LEVEL SECURITY;

-- Patients
DROP POLICY IF EXISTS "ph_patients_select" ON public.population_health_patients;
CREATE POLICY "ph_patients_select"
ON public.population_health_patients
FOR SELECT
USING (public.can_access_population_health(organization_id));

DROP POLICY IF EXISTS "ph_patients_insert" ON public.population_health_patients;
CREATE POLICY "ph_patients_insert"
ON public.population_health_patients
FOR INSERT
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND public.can_access_population_health(organization_id)
);

DROP POLICY IF EXISTS "ph_patients_update" ON public.population_health_patients;
CREATE POLICY "ph_patients_update"
ON public.population_health_patients
FOR UPDATE
USING (public.can_access_population_health(organization_id))
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND public.can_access_population_health(organization_id)
);

DROP POLICY IF EXISTS "ph_patients_admin_all" ON public.population_health_patients;
CREATE POLICY "ph_patients_admin_all"
ON public.population_health_patients
FOR ALL
USING (public.is_admin_or_super_user())
WITH CHECK (public.is_admin_or_super_user());

-- Scans
DROP POLICY IF EXISTS "ph_scans_select" ON public.population_health_scans;
CREATE POLICY "ph_scans_select"
ON public.population_health_scans
FOR SELECT
USING (public.can_access_population_health(organization_id));

DROP POLICY IF EXISTS "ph_scans_insert" ON public.population_health_scans;
CREATE POLICY "ph_scans_insert"
ON public.population_health_scans
FOR INSERT
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND public.can_access_population_health(organization_id)
);

DROP POLICY IF EXISTS "ph_scans_update" ON public.population_health_scans;
CREATE POLICY "ph_scans_update"
ON public.population_health_scans
FOR UPDATE
USING (public.can_access_population_health(organization_id))
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND public.can_access_population_health(organization_id)
);

DROP POLICY IF EXISTS "ph_scans_admin_all" ON public.population_health_scans;
CREATE POLICY "ph_scans_admin_all"
ON public.population_health_scans
FOR ALL
USING (public.is_admin_or_super_user())
WITH CHECK (public.is_admin_or_super_user());

-- Alerts
DROP POLICY IF EXISTS "ph_alerts_select" ON public.population_health_alerts;
CREATE POLICY "ph_alerts_select"
ON public.population_health_alerts
FOR SELECT
USING (public.can_access_population_health(organization_id));

DROP POLICY IF EXISTS "ph_alerts_insert" ON public.population_health_alerts;
CREATE POLICY "ph_alerts_insert"
ON public.population_health_alerts
FOR INSERT
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND public.can_access_population_health(organization_id)
);

DROP POLICY IF EXISTS "ph_alerts_update" ON public.population_health_alerts;
CREATE POLICY "ph_alerts_update"
ON public.population_health_alerts
FOR UPDATE
USING (public.can_access_population_health(organization_id))
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND public.can_access_population_health(organization_id)
);

DROP POLICY IF EXISTS "ph_alerts_admin_all" ON public.population_health_alerts;
CREATE POLICY "ph_alerts_admin_all"
ON public.population_health_alerts
FOR ALL
USING (public.is_admin_or_super_user())
WITH CHECK (public.is_admin_or_super_user());

-- Distribution
DROP POLICY IF EXISTS "ph_dist_select" ON public.population_health_distribution;
CREATE POLICY "ph_dist_select"
ON public.population_health_distribution
FOR SELECT
USING (
  public.can_access_population_health(source_org_id)
  OR public.can_access_population_health(target_org_id)
  OR public.is_admin_or_super_user()
);

DROP POLICY IF EXISTS "ph_dist_insert" ON public.population_health_distribution;
CREATE POLICY "ph_dist_insert"
ON public.population_health_distribution
FOR INSERT
WITH CHECK (
  source_org_id = public.get_user_organization(auth.uid())
  AND public.can_access_population_health(source_org_id)
);

DROP POLICY IF EXISTS "ph_dist_update" ON public.population_health_distribution;
CREATE POLICY "ph_dist_update"
ON public.population_health_distribution
FOR UPDATE
USING (
  public.can_access_population_health(source_org_id)
  OR public.can_access_population_health(target_org_id)
  OR public.is_admin_or_super_user()
)
WITH CHECK (
  public.can_access_population_health(source_org_id)
  OR public.is_admin_or_super_user()
);

DROP POLICY IF EXISTS "ph_dist_admin_all" ON public.population_health_distribution;
CREATE POLICY "ph_dist_admin_all"
ON public.population_health_distribution
FOR ALL
USING (public.is_admin_or_super_user())
WITH CHECK (public.is_admin_or_super_user());
