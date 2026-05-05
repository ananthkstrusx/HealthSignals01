-- Create senior medications table
CREATE TABLE IF NOT EXISTS senior_medications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  medication_name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  frequency TEXT NOT NULL,
  scheduled_time TIME NOT NULL,
  prescribed_by UUID NOT NULL REFERENCES auth.users(id),
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create medication compliance tracking table
CREATE TABLE IF NOT EXISTS medication_compliance (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  medication_id UUID NOT NULL REFERENCES senior_medications(id) ON DELETE CASCADE,
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scheduled_time TIMESTAMP WITH TIME ZONE NOT NULL,
  taken_at TIMESTAMP WITH TIME ZONE,
  confirmed_by UUID NOT NULL REFERENCES auth.users(id),
  status TEXT NOT NULL CHECK (status IN ('taken', 'missed', 'pending')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create senior appointments table
CREATE TABLE IF NOT EXISTS senior_appointments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider_id UUID NOT NULL REFERENCES auth.users(id),
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  appointment_type TEXT NOT NULL CHECK (appointment_type IN ('video', 'in-person', 'phone')),
  status TEXT NOT NULL CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no-show')),
  video_call_url TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create senior care team table
CREATE TABLE IF NOT EXISTS senior_care_team (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  care_provider_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  relationship_type TEXT NOT NULL CHECK (relationship_type IN ('physician', 'nurse', 'caregiver', 'family', 'therapist', 'pharmacist')),
  is_primary BOOLEAN NOT NULL DEFAULT false,
  can_view_health_data BOOLEAN NOT NULL DEFAULT true,
  can_send_messages BOOLEAN NOT NULL DEFAULT true,
  phone_number TEXT,
  availability_status TEXT NOT NULL DEFAULT 'available' CHECK (availability_status IN ('available', 'busy', 'offline')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(senior_id, care_provider_id)
);

-- Create senior mood tracking table
CREATE TABLE IF NOT EXISTS senior_mood_tracking (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mood_level TEXT NOT NULL CHECK (mood_level IN ('great', 'okay', 'down')),
  mood_note TEXT,
  activity_level TEXT,
  sleep_hours NUMERIC(4,1),
  recorded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE senior_medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE medication_compliance ENABLE ROW LEVEL SECURITY;
ALTER TABLE senior_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE senior_care_team ENABLE ROW LEVEL SECURITY;
ALTER TABLE senior_mood_tracking ENABLE ROW LEVEL SECURITY;

-- RLS Policies for senior_medications
CREATE POLICY "Seniors can view their own medications"
  ON senior_medications FOR SELECT
  USING (auth.uid() = senior_id);

CREATE POLICY "Care team can view senior medications"
  ON senior_medications FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM senior_care_team
      WHERE senior_care_team.senior_id = senior_medications.senior_id
      AND senior_care_team.care_provider_id = auth.uid()
      AND senior_care_team.can_view_health_data = true
    )
  );

CREATE POLICY "Authorized providers can create medications"
  ON senior_medications FOR INSERT
  WITH CHECK (auth.uid() = prescribed_by);

CREATE POLICY "Prescribers can update their medications"
  ON senior_medications FOR UPDATE
  USING (auth.uid() = prescribed_by);

-- RLS Policies for medication_compliance
CREATE POLICY "Seniors can view their own compliance"
  ON medication_compliance FOR SELECT
  USING (auth.uid() = senior_id);

CREATE POLICY "Care team can view compliance"
  ON medication_compliance FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM senior_care_team
      WHERE senior_care_team.senior_id = medication_compliance.senior_id
      AND senior_care_team.care_provider_id = auth.uid()
    )
  );

CREATE POLICY "Seniors can record compliance"
  ON medication_compliance FOR INSERT
  WITH CHECK (auth.uid() = senior_id OR auth.uid() = confirmed_by);

-- RLS Policies for senior_appointments
CREATE POLICY "Seniors can view their appointments"
  ON senior_appointments FOR SELECT
  USING (auth.uid() = senior_id);

CREATE POLICY "Providers can view their appointments"
  ON senior_appointments FOR SELECT
  USING (auth.uid() = provider_id);

CREATE POLICY "Care team can view appointments"
  ON senior_appointments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM senior_care_team
      WHERE senior_care_team.senior_id = senior_appointments.senior_id
      AND senior_care_team.care_provider_id = auth.uid()
    )
  );

CREATE POLICY "Authorized users can create appointments"
  ON senior_appointments FOR INSERT
  WITH CHECK (
    auth.uid() = senior_id OR
    auth.uid() = provider_id OR
    EXISTS (
      SELECT 1 FROM senior_care_team
      WHERE senior_care_team.senior_id = senior_appointments.senior_id
      AND senior_care_team.care_provider_id = auth.uid()
    )
  );

CREATE POLICY "Providers can update appointments"
  ON senior_appointments FOR UPDATE
  USING (auth.uid() = provider_id OR auth.uid() = senior_id);

-- RLS Policies for senior_care_team
CREATE POLICY "Seniors can view their care team"
  ON senior_care_team FOR SELECT
  USING (auth.uid() = senior_id);

CREATE POLICY "Care providers can view their assignments"
  ON senior_care_team FOR SELECT
  USING (auth.uid() = care_provider_id);

CREATE POLICY "Seniors can manage their care team"
  ON senior_care_team FOR ALL
  USING (auth.uid() = senior_id);

-- RLS Policies for senior_mood_tracking
CREATE POLICY "Seniors can view their mood tracking"
  ON senior_mood_tracking FOR SELECT
  USING (auth.uid() = senior_id);

CREATE POLICY "Care team can view mood tracking"
  ON senior_mood_tracking FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM senior_care_team
      WHERE senior_care_team.senior_id = senior_mood_tracking.senior_id
      AND senior_care_team.care_provider_id = auth.uid()
    )
  );

CREATE POLICY "Seniors can record their mood"
  ON senior_mood_tracking FOR INSERT
  WITH CHECK (auth.uid() = senior_id);

-- Create indexes for performance
CREATE INDEX idx_senior_medications_senior_id ON senior_medications(senior_id);
CREATE INDEX idx_medication_compliance_senior_id ON medication_compliance(senior_id);
CREATE INDEX idx_medication_compliance_medication_id ON medication_compliance(medication_id);
CREATE INDEX idx_senior_appointments_senior_id ON senior_appointments(senior_id);
CREATE INDEX idx_senior_appointments_provider_id ON senior_appointments(provider_id);
CREATE INDEX idx_senior_care_team_senior_id ON senior_care_team(senior_id);
CREATE INDEX idx_senior_care_team_provider_id ON senior_care_team(care_provider_id);
CREATE INDEX idx_senior_mood_tracking_senior_id ON senior_mood_tracking(senior_id);

-- Create update timestamp trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_senior_medications_updated_at
  BEFORE UPDATE ON senior_medications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_senior_appointments_updated_at
  BEFORE UPDATE ON senior_appointments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();