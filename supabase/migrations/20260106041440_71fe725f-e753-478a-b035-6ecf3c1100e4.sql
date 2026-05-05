-- Dashboard Section Configuration Table for RBAC
-- Allows organization admins to configure dashboard section visibility per role

CREATE TABLE public.dashboard_section_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dashboard_type TEXT NOT NULL CHECK (dashboard_type IN ('main', 'twinsphere', 'senior_care')),
  section_id TEXT NOT NULL,
  section_name TEXT NOT NULL,
  section_order INTEGER DEFAULT 0,
  allowed_roles public.user_role[] NOT NULL DEFAULT '{}',
  is_enabled BOOLEAN DEFAULT true,
  is_collapsible BOOLEAN DEFAULT true,
  default_collapsed BOOLEAN DEFAULT false,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create unique index that handles NULL organization_id
CREATE UNIQUE INDEX dashboard_section_config_unique_idx 
  ON public.dashboard_section_config (dashboard_type, section_id, COALESCE(organization_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- Enable RLS
ALTER TABLE public.dashboard_section_config ENABLE ROW LEVEL SECURITY;

-- Create secure function to check if user is org admin
CREATE OR REPLACE FUNCTION public.is_org_admin_for_config(config_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('org_admin', 'super_user')
    AND (
      config_org_id IS NULL 
      OR p.organization_id = config_org_id
      OR ur.role = 'super_user'
    )
  )
$$;

-- RLS Policy: Users can read global config or their org's config
CREATE POLICY "Users can read dashboard config"
  ON public.dashboard_section_config FOR SELECT
  TO authenticated
  USING (
    organization_id IS NULL 
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND organization_id = dashboard_section_config.organization_id
    )
  );

-- RLS Policy: Org admins and super users can manage their org's config
CREATE POLICY "Org admins can manage dashboard config"
  ON public.dashboard_section_config FOR ALL
  TO authenticated
  USING (public.is_org_admin_for_config(organization_id))
  WITH CHECK (public.is_org_admin_for_config(organization_id));

-- Create trigger for updated_at
CREATE TRIGGER update_dashboard_section_config_updated_at
  BEFORE UPDATE ON public.dashboard_section_config
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Seed default configuration for TwinSphere Dashboard (accordion sections)
INSERT INTO public.dashboard_section_config (dashboard_type, section_id, section_name, section_order, allowed_roles, is_enabled, default_collapsed) VALUES
-- TwinSphere Overview Panel sections
('twinsphere', 'vitals', 'Vitals & Biomarkers', 1, ARRAY['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user', 'senior', 'family_member']::public.user_role[], true, false),
('twinsphere', 'functional', 'Functional Health', 2, ARRAY['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user', 'senior']::public.user_role[], true, false),
('twinsphere', 'activity', 'Activity & Lifestyle', 3, ARRAY['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user', 'senior', 'family_member']::public.user_role[], true, true),
('twinsphere', 'symptoms', 'Symptoms & Conditions', 4, ARRAY['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user']::public.user_role[], true, true),
('twinsphere', 'care', 'Care Management', 5, ARRAY['physician', 'nurse', 'pa_admin', 'org_admin', 'super_user']::public.user_role[], true, true),
('twinsphere', 'emr', 'EMR Integration', 6, ARRAY['physician', 'pa_admin', 'org_admin', 'super_user']::public.user_role[], true, true),

-- Main Dashboard sections
('main', 'health_overview', 'Health Overview & TwinSphere™', 1, ARRAY['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user', 'senior', 'family_member']::public.user_role[], true, false),
('main', 'vitals', 'Real-Time Vitals', 2, ARRAY['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user', 'senior', 'family_member']::public.user_role[], true, false),
('main', 'risk_assessment', 'AI Risk Assessment', 3, ARRAY['physician', 'nurse', 'pa_admin', 'org_admin', 'super_user']::public.user_role[], true, false),
('main', 'biomarkers', 'Advanced Biomarkers', 4, ARRAY['physician', 'nurse', 'pa_admin', 'org_admin', 'super_user']::public.user_role[], true, true),
('main', 'appointments', 'Appointments & Care', 5, ARRAY['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user', 'senior']::public.user_role[], true, true),
('main', 'emr', 'EMR Status', 6, ARRAY['physician', 'pa_admin', 'org_admin', 'super_user']::public.user_role[], true, true);