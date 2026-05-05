
-- Create user_organizations junction table for many-to-many relationship
CREATE TABLE IF NOT EXISTS public.user_organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, organization_id)
);

-- Enable RLS
ALTER TABLE public.user_organizations ENABLE ROW LEVEL SECURITY;

-- Create policies for user_organizations
CREATE POLICY "Users can view their own organization memberships"
  ON public.user_organizations
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Super users and org admins can view all organization memberships"
  ON public.user_organizations
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('super_user', 'org_admin')
    )
  );

CREATE POLICY "Super users can manage organization memberships"
  ON public.user_organizations
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role = 'super_user'
    )
  );

-- Migrate existing data from profiles.organization_id to user_organizations
INSERT INTO public.user_organizations (user_id, organization_id)
SELECT id, organization_id
FROM public.profiles
WHERE organization_id IS NOT NULL
ON CONFLICT (user_id, organization_id) DO NOTHING;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_user_organizations_user_id ON public.user_organizations(user_id);
CREATE INDEX IF NOT EXISTS idx_user_organizations_org_id ON public.user_organizations(organization_id);

-- Add trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_user_organizations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_organizations_updated_at
  BEFORE UPDATE ON public.user_organizations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_user_organizations_updated_at();

-- Add asubramanian@forecura.ai to all Forecura organizations
INSERT INTO public.user_organizations (user_id, organization_id)
SELECT 
  p.id,
  o.id
FROM public.profiles p
CROSS JOIN public.organizations o
WHERE p.contact_email = 'asubramanian@forecura.ai'
  AND o.name LIKE 'Forecura%'
ON CONFLICT (user_id, organization_id) DO NOTHING;
