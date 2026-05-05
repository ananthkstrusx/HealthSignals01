
-- Caregiver Onboarding table
CREATE TABLE public.caregiver_onboarding (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  country TEXT,
  region TEXT,
  relationship_to_patient TEXT NOT NULL,
  facility_id TEXT,
  caregiver_frequency TEXT,
  care_setting TEXT,
  involvement_level TEXT,
  comfortable_instructions BOOLEAN DEFAULT false,
  comfortable_positioning BOOLEAN DEFAULT false,
  comfortable_stopping BOOLEAN DEFAULT false,
  safety_acknowledged BOOLEAN DEFAULT false,
  safety_acknowledged_at TIMESTAMPTZ,
  consent_boundary_acknowledged BOOLEAN DEFAULT false,
  consent_boundary_acknowledged_at TIMESTAMPTZ,
  onboarding_status TEXT DEFAULT 'incomplete',
  onboarding_completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.caregiver_onboarding ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own caregiver onboarding"
  ON public.caregiver_onboarding FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Super users read all caregiver onboarding"
  ON public.caregiver_onboarding FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'super_user'));
