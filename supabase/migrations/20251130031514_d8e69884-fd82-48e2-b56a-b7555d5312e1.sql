-- ============================================
-- MFA ENFORCEMENT FOR ADMINS
-- ============================================
-- This migration creates the infrastructure for enforcing
-- MFA (AAL2) requirements for administrator roles.

-- Create MFA requirements table
CREATE TABLE IF NOT EXISTS public.mfa_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role public.user_role NOT NULL UNIQUE,
  mfa_required BOOLEAN NOT NULL DEFAULT false,
  grace_period_hours INTEGER DEFAULT 0,
  enforcement_level TEXT DEFAULT 'hard' CHECK (enforcement_level IN ('soft', 'hard')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.mfa_requirements ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Only admins can view/modify MFA requirements
CREATE POLICY "Super users can view MFA requirements"
  ON public.mfa_requirements
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role = 'super_user'
    )
  );

CREATE POLICY "Super users can modify MFA requirements"
  ON public.mfa_requirements
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role = 'super_user'
    )
  );

-- Insert default MFA requirements for admin roles
INSERT INTO public.mfa_requirements (role, mfa_required, grace_period_hours, enforcement_level)
VALUES 
  ('super_user', true, 0, 'hard'),
  ('org_admin', true, 0, 'hard'),
  ('pa_admin', true, 0, 'hard')
ON CONFLICT (role) DO UPDATE SET
  mfa_required = EXCLUDED.mfa_required,
  enforcement_level = EXCLUDED.enforcement_level,
  updated_at = now();

-- Create function to check if user's role requires MFA
CREATE OR REPLACE FUNCTION public.role_requires_mfa(p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_requires_mfa BOOLEAN := false;
BEGIN
  -- Check if any of user's roles require MFA
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.mfa_requirements mr ON ur.role = mr.role
    WHERE ur.user_id = p_user_id
    AND mr.mfa_required = true
  ) INTO v_requires_mfa;
  
  RETURN v_requires_mfa;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to validate AAL2 for admin operations (in public schema)
CREATE OR REPLACE FUNCTION public.require_aal2_for_admins()
RETURNS BOOLEAN AS $$
DECLARE
  v_user_id UUID;
  v_aal TEXT;
BEGIN
  -- Get current user ID
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RETURN false;
  END IF;
  
  -- Check if user's role requires MFA
  IF NOT public.role_requires_mfa(v_user_id) THEN
    -- Non-admin roles don't need MFA
    RETURN true;
  END IF;
  
  -- Admin role requires AAL2
  -- Get AAL from JWT
  v_aal := COALESCE((auth.jwt() ->> 'aal'), 'aal1');
  
  RETURN v_aal = 'aal2';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_mfa_requirements_role ON public.mfa_requirements(role);

-- Add trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_mfa_requirements_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_mfa_requirements_updated_at
  BEFORE UPDATE ON public.mfa_requirements
  FOR EACH ROW
  EXECUTE FUNCTION public.update_mfa_requirements_updated_at();

-- Add comments
COMMENT ON TABLE public.mfa_requirements IS 'Defines which roles require multi-factor authentication (MFA/AAL2)';
COMMENT ON FUNCTION public.require_aal2_for_admins() IS 'Validates that admin users have completed MFA (AAL2) - use in RLS policies';
COMMENT ON FUNCTION public.role_requires_mfa(UUID) IS 'Checks if a user role requires MFA based on mfa_requirements table';
