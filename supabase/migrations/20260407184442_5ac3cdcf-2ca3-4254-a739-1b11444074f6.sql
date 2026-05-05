CREATE TABLE public.tenant_enabled_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  module_id TEXT NOT NULL,
  enabled_at TIMESTAMPTZ DEFAULT now(),
  enabled_by UUID REFERENCES auth.users(id),
  UNIQUE(organization_id, module_id)
);

ALTER TABLE public.tenant_enabled_modules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Elevated admins manage tenant modules"
  ON public.tenant_enabled_modules FOR ALL TO authenticated
  USING (public.is_elevated_admin())
  WITH CHECK (public.is_elevated_admin());

CREATE POLICY "Users read own org modules"
  ON public.tenant_enabled_modules FOR SELECT TO authenticated
  USING (organization_id = (
    SELECT organization_id FROM public.profiles WHERE id = auth.uid()
  ));