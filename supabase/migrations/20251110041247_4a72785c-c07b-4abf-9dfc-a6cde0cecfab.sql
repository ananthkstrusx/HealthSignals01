-- Create organization_domains table for domain management
CREATE TABLE IF NOT EXISTS public.organization_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  domain TEXT NOT NULL,
  verification_token TEXT NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
  verification_method TEXT NOT NULL DEFAULT 'TXT', -- TXT, CNAME, or FILE
  status TEXT NOT NULL DEFAULT 'pending', -- pending, verifying, verified, failed
  verified_at TIMESTAMP WITH TIME ZONE,
  last_check_at TIMESTAMP WITH TIME ZONE,
  failure_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(organization_id, domain)
);

-- Enable RLS
ALTER TABLE public.organization_domains ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view domains for their organization
CREATE POLICY "Users can view their organization domains"
  ON public.organization_domains
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id 
      FROM public.profiles 
      WHERE id = auth.uid()
    )
  );

-- Policy: Super users can insert domains for their organization
CREATE POLICY "Super users can insert organization domains"
  ON public.organization_domains
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      JOIN public.user_roles ur ON ur.user_id = p.id
      WHERE p.id = auth.uid()
      AND p.organization_id = organization_domains.organization_id
      AND ur.role = 'super_user'
    )
  );

-- Policy: Super users can update domains for their organization
CREATE POLICY "Super users can update organization domains"
  ON public.organization_domains
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      JOIN public.user_roles ur ON ur.user_id = p.id
      WHERE p.id = auth.uid()
      AND p.organization_id = organization_domains.organization_id
      AND ur.role = 'super_user'
    )
  );

-- Policy: Super users can delete domains for their organization
CREATE POLICY "Super users can delete organization domains"
  ON public.organization_domains
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      JOIN public.user_roles ur ON ur.user_id = p.id
      WHERE p.id = auth.uid()
      AND p.organization_id = organization_domains.organization_id
      AND ur.role = 'super_user'
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_organization_domains_org_id ON public.organization_domains(organization_id);
CREATE INDEX IF NOT EXISTS idx_organization_domains_status ON public.organization_domains(status);
CREATE INDEX IF NOT EXISTS idx_organization_domains_domain ON public.organization_domains(domain);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_organization_domains_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
CREATE TRIGGER update_organization_domains_updated_at
  BEFORE UPDATE ON public.organization_domains
  FOR EACH ROW
  EXECUTE FUNCTION public.update_organization_domains_updated_at();