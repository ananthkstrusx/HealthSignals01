-- Create teams consultation recordings table
CREATE TABLE IF NOT EXISTS public.teams_consultation_recordings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE CASCADE,
  patient_id UUID,
  physician_id UUID,
  teams_meeting_id TEXT NOT NULL,
  recording_url TEXT,
  recording_status TEXT DEFAULT 'pending' CHECK (recording_status IN ('pending', 'recording', 'processing', 'available', 'failed', 'expired')),
  transcription_text TEXT,
  transcription_status TEXT DEFAULT 'pending' CHECK (transcription_status IN ('pending', 'processing', 'completed', 'failed')),
  transcription_vtt_url TEXT,
  recording_duration_seconds INTEGER,
  recording_started_at TIMESTAMPTZ,
  recording_ended_at TIMESTAMPTZ,
  file_size_bytes BIGINT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_teams_recordings_appointment ON public.teams_consultation_recordings(appointment_id);
CREATE INDEX IF NOT EXISTS idx_teams_recordings_patient ON public.teams_consultation_recordings(patient_id);
CREATE INDEX IF NOT EXISTS idx_teams_recordings_physician ON public.teams_consultation_recordings(physician_id);
CREATE INDEX IF NOT EXISTS idx_teams_recordings_meeting ON public.teams_consultation_recordings(teams_meeting_id);

-- Create transcription segments table
CREATE TABLE IF NOT EXISTS public.teams_transcription_segments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recording_id UUID REFERENCES public.teams_consultation_recordings(id) ON DELETE CASCADE,
  speaker_name TEXT,
  speaker_role TEXT,
  segment_text TEXT NOT NULL,
  start_time_seconds NUMERIC NOT NULL,
  end_time_seconds NUMERIC NOT NULL,
  confidence_score NUMERIC,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transcription_segments_recording ON public.teams_transcription_segments(recording_id);

-- Enable RLS
ALTER TABLE public.teams_consultation_recordings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams_transcription_segments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for teams_consultation_recordings
-- Physicians can view their own recordings
CREATE POLICY "Physicians can view their recordings"
  ON public.teams_consultation_recordings
  FOR SELECT
  TO authenticated
  USING (
    physician_id = auth.uid() OR
    public.is_admin_or_super_user()
  );

-- Patients can view their own recordings
CREATE POLICY "Patients can view their recordings"
  ON public.teams_consultation_recordings
  FOR SELECT
  TO authenticated
  USING (
    patient_id = auth.uid()
  );

-- Only physicians can create recordings
CREATE POLICY "Physicians can create recordings"
  ON public.teams_consultation_recordings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    physician_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('physician', 'nurse', 'org_admin', 'super_user')
    )
  );

-- Only physicians can update their recordings
CREATE POLICY "Physicians can update recordings"
  ON public.teams_consultation_recordings
  FOR UPDATE
  TO authenticated
  USING (physician_id = auth.uid())
  WITH CHECK (physician_id = auth.uid());

-- RLS Policies for teams_transcription_segments
CREATE POLICY "View transcription segments"
  ON public.teams_transcription_segments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.teams_consultation_recordings
      WHERE id = recording_id
      AND (physician_id = auth.uid() OR patient_id = auth.uid() OR public.is_admin_or_super_user())
    )
  );

CREATE POLICY "Insert transcription segments"
  ON public.teams_transcription_segments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.teams_consultation_recordings
      WHERE id = recording_id
      AND physician_id = auth.uid()
    )
  );

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION public.update_teams_recordings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER update_teams_recordings_updated_at
  BEFORE UPDATE ON public.teams_consultation_recordings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_teams_recordings_updated_at();