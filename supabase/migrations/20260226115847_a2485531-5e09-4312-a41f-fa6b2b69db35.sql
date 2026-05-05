
-- Governance Models table: tracks AI model versions across products
CREATE TABLE public.governance_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product TEXT NOT NULL CHECK (product IN ('acuvital_one', 'physiotrace', 'twinsphere')),
  model_name TEXT NOT NULL,
  version TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'rolled_back')),
  change_rationale TEXT,
  performance_deltas JSONB DEFAULT '{}'::jsonb,
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.governance_models ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super users can manage governance models"
  ON public.governance_models
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_user'))
  WITH CHECK (public.has_role(auth.uid(), 'super_user'));

-- Governance Overrides table: human-in-the-loop decision logging
CREATE TABLE public.governance_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product TEXT NOT NULL CHECK (product IN ('acuvital_one', 'physiotrace', 'twinsphere')),
  output_type TEXT NOT NULL,
  original_output JSONB DEFAULT '{}'::jsonb,
  human_decision TEXT NOT NULL CHECK (human_decision IN ('accept', 'override', 'flag_for_review')),
  justification TEXT,
  overridden_by UUID NOT NULL,
  role TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.governance_overrides ENABLE ROW LEVEL SECURITY;

-- Authenticated users can insert their own overrides
CREATE POLICY "Authenticated users can insert overrides"
  ON public.governance_overrides
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = overridden_by);

-- Super users can view all overrides
CREATE POLICY "Super users can view all overrides"
  ON public.governance_overrides
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_user'));
