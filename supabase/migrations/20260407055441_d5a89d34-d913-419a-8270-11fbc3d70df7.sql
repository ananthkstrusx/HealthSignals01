
-- Create care_team_routing_requests table
CREATE TABLE public.care_team_routing_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  physician_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'auto_routed', 'escalated')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('critical', 'high', 'normal')),
  risk_score NUMERIC(5,4) DEFAULT 0,
  sla_deadline_at TIMESTAMPTZ,
  escalation_level INTEGER NOT NULL DEFAULT 1,
  ai_match_score NUMERIC(5,4) DEFAULT NULL,
  ai_match_factors JSONB DEFAULT NULL,
  accepted_at TIMESTAMPTZ DEFAULT NULL,
  declined_at TIMESTAMPTZ DEFAULT NULL,
  routed_at TIMESTAMPTZ DEFAULT NULL,
  routed_to_physician_id UUID DEFAULT NULL REFERENCES auth.users(id),
  decline_reason TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create clinical_escalation_log table
CREATE TABLE public.clinical_escalation_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  request_id UUID NOT NULL REFERENCES public.care_team_routing_requests(id) ON DELETE CASCADE,
  from_physician_id UUID REFERENCES auth.users(id),
  to_physician_id UUID REFERENCES auth.users(id),
  escalation_level INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_care_team_routing_patient ON public.care_team_routing_requests(patient_id);
CREATE INDEX idx_care_team_routing_physician ON public.care_team_routing_requests(physician_id);
CREATE INDEX idx_care_team_routing_status ON public.care_team_routing_requests(status);
CREATE INDEX idx_care_team_routing_sla ON public.care_team_routing_requests(sla_deadline_at) WHERE status = 'pending';
CREATE INDEX idx_clinical_escalation_request ON public.clinical_escalation_log(request_id);

-- Enable RLS
ALTER TABLE public.care_team_routing_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_escalation_log ENABLE ROW LEVEL SECURITY;

-- RLS for care_team_routing_requests
CREATE POLICY "Patients view own requests"
  ON public.care_team_routing_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = patient_id);

CREATE POLICY "Clinicians view assigned requests"
  ON public.care_team_routing_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = physician_id OR auth.uid() = routed_to_physician_id);

CREATE POLICY "Admins view all requests"
  ON public.care_team_routing_requests FOR SELECT
  TO authenticated
  USING (public.is_elevated_admin());

CREATE POLICY "Patients create requests"
  ON public.care_team_routing_requests FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Clinicians update assigned requests"
  ON public.care_team_routing_requests FOR UPDATE
  TO authenticated
  USING (auth.uid() = physician_id OR auth.uid() = routed_to_physician_id);

CREATE POLICY "Admins update any request"
  ON public.care_team_routing_requests FOR UPDATE
  TO authenticated
  USING (public.is_elevated_admin());

-- RLS for clinical_escalation_log
CREATE POLICY "View escalation for own requests"
  ON public.clinical_escalation_log FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.care_team_routing_requests r
      WHERE r.id = request_id
        AND (r.patient_id = auth.uid() OR r.physician_id = auth.uid() OR r.routed_to_physician_id = auth.uid())
    )
  );

CREATE POLICY "Admins view all escalations"
  ON public.clinical_escalation_log FOR SELECT
  TO authenticated
  USING (public.is_elevated_admin());

CREATE POLICY "System inserts escalations"
  ON public.clinical_escalation_log FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Updated_at trigger
CREATE TRIGGER update_care_team_routing_updated_at
  BEFORE UPDATE ON public.care_team_routing_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
