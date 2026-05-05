-- Create caregiver_seniors table to manage seniors under caregiver supervision
CREATE TABLE IF NOT EXISTS public.caregiver_seniors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caregiver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  relationship_type TEXT NOT NULL, -- e.g., 'professional', 'family', 'volunteer'
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'active', 'inactive'
  consent_status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'revoked'
  consent_date TIMESTAMP WITH TIME ZONE,
  consent_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(caregiver_id, senior_id)
);

-- Create senior_family_approvals table for family member management with senior approval
CREATE TABLE IF NOT EXISTS public.senior_family_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  family_member_id UUID NOT NULL,
  approval_status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  requested_permissions JSONB NOT NULL DEFAULT '{"can_view_medical_records": false, "can_book_appointments": false}'::jsonb,
  approved_permissions JSONB,
  requested_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  approved_at TIMESTAMP WITH TIME ZONE,
  approval_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(senior_id, family_member_id)
);

-- Create care_team_consent_requests table for explicit consent management
CREATE TABLE IF NOT EXISTS public.care_team_consent_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  care_team_member_id UUID NOT NULL REFERENCES public.medical_teams(id) ON DELETE CASCADE,
  requested_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  consent_status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  consent_scope JSONB NOT NULL DEFAULT '{"health_monitoring": true, "medication_management": false, "appointment_scheduling": false}'::jsonb,
  approved_scope JSONB,
  request_message TEXT,
  response_message TEXT,
  approved_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(senior_id, care_team_member_id)
);

-- Enable RLS on all tables
ALTER TABLE public.caregiver_seniors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.senior_family_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.care_team_consent_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies for caregiver_seniors
CREATE POLICY "Caregivers can view their assigned seniors"
ON public.caregiver_seniors FOR SELECT
USING (auth.uid() = caregiver_id OR auth.uid() = senior_id);

CREATE POLICY "Caregivers can insert their seniors"
ON public.caregiver_seniors FOR INSERT
WITH CHECK (auth.uid() = caregiver_id);

CREATE POLICY "Caregivers can update their senior assignments"
ON public.caregiver_seniors FOR UPDATE
USING (auth.uid() = caregiver_id OR auth.uid() = senior_id);

CREATE POLICY "Seniors can approve/revoke caregiver access"
ON public.caregiver_seniors FOR UPDATE
USING (auth.uid() = senior_id);

-- RLS Policies for senior_family_approvals
CREATE POLICY "Seniors and requesters can view family approval requests"
ON public.senior_family_approvals FOR SELECT
USING (auth.uid() = senior_id OR auth.uid() = requested_by);

CREATE POLICY "Caregivers can request family member approvals"
ON public.senior_family_approvals FOR INSERT
WITH CHECK (auth.uid() = requested_by);

CREATE POLICY "Seniors can approve family member requests"
ON public.senior_family_approvals FOR UPDATE
USING (auth.uid() = senior_id);

-- RLS Policies for care_team_consent_requests
CREATE POLICY "Seniors and requesters can view consent requests"
ON public.care_team_consent_requests FOR SELECT
USING (auth.uid() = senior_id OR auth.uid() = requested_by);

CREATE POLICY "Caregivers can create consent requests"
ON public.care_team_consent_requests FOR INSERT
WITH CHECK (auth.uid() = requested_by);

CREATE POLICY "Seniors can approve consent requests"
ON public.care_team_consent_requests FOR UPDATE
USING (auth.uid() = senior_id);

-- Create indexes for better query performance
CREATE INDEX idx_caregiver_seniors_caregiver ON public.caregiver_seniors(caregiver_id);
CREATE INDEX idx_caregiver_seniors_senior ON public.caregiver_seniors(senior_id);
CREATE INDEX idx_caregiver_seniors_status ON public.caregiver_seniors(status, consent_status);

CREATE INDEX idx_family_approvals_senior ON public.senior_family_approvals(senior_id);
CREATE INDEX idx_family_approvals_status ON public.senior_family_approvals(approval_status);

CREATE INDEX idx_consent_requests_senior ON public.care_team_consent_requests(senior_id);
CREATE INDEX idx_consent_requests_status ON public.care_team_consent_requests(consent_status);

-- Create trigger function for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
CREATE TRIGGER update_caregiver_seniors_updated_at
BEFORE UPDATE ON public.caregiver_seniors
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_family_approvals_updated_at
BEFORE UPDATE ON public.senior_family_approvals
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_consent_requests_updated_at
BEFORE UPDATE ON public.care_team_consent_requests
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();