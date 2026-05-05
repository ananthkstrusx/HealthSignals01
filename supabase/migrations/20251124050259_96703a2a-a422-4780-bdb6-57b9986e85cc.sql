-- Nurse Vital Readings Table
CREATE TABLE IF NOT EXISTS public.nurse_vital_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recorded_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reading_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  -- Vital signs
  blood_pressure_systolic INTEGER,
  blood_pressure_diastolic INTEGER,
  heart_rate INTEGER,
  respiratory_rate INTEGER,
  temperature DECIMAL(4,1),
  oxygen_saturation INTEGER,
  blood_glucose INTEGER,
  weight DECIMAL(5,2),
  
  -- Additional data
  notes TEXT,
  recorder_name TEXT NOT NULL,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Nurse Incident Reports Table
CREATE TABLE IF NOT EXISTS public.nurse_incident_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reported_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reporter_name TEXT NOT NULL,
  
  incident_type TEXT NOT NULL CHECK (incident_type IN ('fall', 'fever', 'confusion', 'medication', 'behavioral', 'other')),
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reported', 'in_progress', 'resolved')),
  
  description TEXT NOT NULL,
  immediate_action_taken TEXT,
  
  incident_time TIMESTAMP WITH TIME ZONE NOT NULL,
  reported_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolved_by UUID REFERENCES auth.users(id),
  
  metadata JSONB DEFAULT '{}'::jsonb,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Nurse Shift Handovers Table
CREATE TABLE IF NOT EXISTS public.nurse_shift_handovers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_type TEXT NOT NULL CHECK (shift_type IN ('morning', 'afternoon', 'evening', 'night')),
  
  handed_over_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  handed_over_by_name TEXT NOT NULL,
  handed_over_to UUID REFERENCES auth.users(id),
  handed_over_to_name TEXT,
  
  handover_notes TEXT NOT NULL,
  highlights TEXT[] DEFAULT '{}',
  
  shift_date DATE NOT NULL DEFAULT CURRENT_DATE,
  handover_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  patient_summaries JSONB DEFAULT '[]'::jsonb,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_nurse_vitals_senior ON public.nurse_vital_readings(senior_id, reading_date DESC);
CREATE INDEX IF NOT EXISTS idx_nurse_vitals_recorder ON public.nurse_vital_readings(recorded_by);
CREATE INDEX IF NOT EXISTS idx_nurse_incidents_senior ON public.nurse_incident_reports(senior_id, incident_time DESC);
CREATE INDEX IF NOT EXISTS idx_nurse_incidents_status ON public.nurse_incident_reports(status, severity);
CREATE INDEX IF NOT EXISTS idx_nurse_handovers_date ON public.nurse_shift_handovers(shift_date DESC, handover_time DESC);
CREATE INDEX IF NOT EXISTS idx_nurse_handovers_nurse ON public.nurse_shift_handovers(handed_over_by);

-- Enable RLS
ALTER TABLE public.nurse_vital_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nurse_incident_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nurse_shift_handovers ENABLE ROW LEVEL SECURITY;

-- RLS Policies for Nurse Vital Readings
CREATE POLICY "Nurses and admins can view all vitals"
  ON public.nurse_vital_readings FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('nurse', 'physician', 'org_admin', 'super_user')
    )
    OR senior_id = auth.uid()
  );

CREATE POLICY "Nurses can insert vital readings"
  ON public.nurse_vital_readings FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('nurse', 'physician', 'org_admin', 'super_user')
    )
    AND recorded_by = auth.uid()
  );

CREATE POLICY "Nurses can update their own vital readings"
  ON public.nurse_vital_readings FOR UPDATE
  TO authenticated
  USING (recorded_by = auth.uid())
  WITH CHECK (recorded_by = auth.uid());

-- RLS Policies for Incident Reports
CREATE POLICY "Medical staff can view incident reports"
  ON public.nurse_incident_reports FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('nurse', 'physician', 'org_admin', 'super_user')
    )
    OR senior_id = auth.uid()
  );

CREATE POLICY "Nurses can create incident reports"
  ON public.nurse_incident_reports FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('nurse', 'physician', 'org_admin', 'super_user')
    )
    AND reported_by = auth.uid()
  );

CREATE POLICY "Nurses can update incident reports"
  ON public.nurse_incident_reports FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('nurse', 'physician', 'org_admin', 'super_user')
    )
  );

-- RLS Policies for Shift Handovers
CREATE POLICY "Nurses can view shift handovers"
  ON public.nurse_shift_handovers FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('nurse', 'physician', 'org_admin', 'super_user')
    )
  );

CREATE POLICY "Nurses can create shift handovers"
  ON public.nurse_shift_handovers FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('nurse', 'physician', 'org_admin', 'super_user')
    )
    AND handed_over_by = auth.uid()
  );

CREATE POLICY "Nurses can update their own handovers"
  ON public.nurse_shift_handovers FOR UPDATE
  TO authenticated
  USING (handed_over_by = auth.uid())
  WITH CHECK (handed_over_by = auth.uid());

-- Triggers for updated_at
CREATE TRIGGER update_nurse_vital_readings_updated_at
  BEFORE UPDATE ON public.nurse_vital_readings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_nurse_incident_reports_updated_at
  BEFORE UPDATE ON public.nurse_incident_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_nurse_shift_handovers_updated_at
  BEFORE UPDATE ON public.nurse_shift_handovers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();