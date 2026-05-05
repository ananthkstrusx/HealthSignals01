-- Enhance appointments table with Teams integration fields
ALTER TABLE public.appointments
ADD COLUMN IF NOT EXISTS teams_event_id TEXT,
ADD COLUMN IF NOT EXISTS teams_join_url TEXT,
ADD COLUMN IF NOT EXISTS teams_online_meeting_id TEXT,
ADD COLUMN IF NOT EXISTS is_synced_to_teams BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS consultation_fee DECIMAL(10,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS teams_recording_url TEXT,
ADD COLUMN IF NOT EXISTS teams_transcription_url TEXT;

-- Enhance physician_schedules table with consultation types
ALTER TABLE public.physician_schedules
ADD COLUMN IF NOT EXISTS consultation_type TEXT DEFAULT 'video',
ADD COLUMN IF NOT EXISTS consultation_fee DECIMAL(10,2) DEFAULT 150.00,
ADD COLUMN IF NOT EXISTS teams_calendar_synced BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS location TEXT;

-- Create table for real-time availability slots
CREATE TABLE IF NOT EXISTS public.provider_availability_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  slot_date DATE NOT NULL,
  slot_time TIME NOT NULL,
  slot_end_time TIME NOT NULL,
  is_booked BOOLEAN DEFAULT false,
  consultation_type TEXT DEFAULT 'video',
  consultation_fee DECIMAL(10,2) DEFAULT 150.00,
  max_participants INT DEFAULT 1,
  current_participants INT DEFAULT 0,
  teams_event_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(provider_id, slot_date, slot_time)
);

-- Enable RLS on provider_availability_slots
ALTER TABLE public.provider_availability_slots ENABLE ROW LEVEL SECURITY;

-- Policy: Everyone can view available slots
CREATE POLICY "Anyone can view available slots"
ON public.provider_availability_slots
FOR SELECT
USING (true);

-- Policy: Providers can manage their own slots
CREATE POLICY "Providers can manage their own availability"
ON public.provider_availability_slots
FOR ALL
USING (auth.uid() = provider_id);

-- Policy: Admins can manage all slots
CREATE POLICY "Admins can manage all availability slots"
ON public.provider_availability_slots
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('super_user', 'org_admin')
  )
);

-- Create table for Teams integration credentials
CREATE TABLE IF NOT EXISTS public.teams_integration_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  access_token_encrypted TEXT,
  refresh_token_encrypted TEXT,
  token_expires_at TIMESTAMP WITH TIME ZONE,
  calendar_id TEXT,
  is_active BOOLEAN DEFAULT true,
  last_sync_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable RLS on teams_integration_settings
ALTER TABLE public.teams_integration_settings ENABLE ROW LEVEL SECURITY;

-- Policy: Users can manage their own Teams settings
CREATE POLICY "Users can manage their own Teams settings"
ON public.teams_integration_settings
FOR ALL
USING (auth.uid() = user_id);

-- Create function to auto-update updated_at
CREATE OR REPLACE FUNCTION update_provider_availability_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for provider_availability_slots
CREATE TRIGGER update_provider_availability_slots_updated_at
BEFORE UPDATE ON public.provider_availability_slots
FOR EACH ROW
EXECUTE FUNCTION update_provider_availability_updated_at();

-- Create trigger for teams_integration_settings
CREATE TRIGGER update_teams_integration_settings_updated_at
BEFORE UPDATE ON public.teams_integration_settings
FOR EACH ROW
EXECUTE FUNCTION update_provider_availability_updated_at();

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_provider_slots_date_provider 
ON public.provider_availability_slots(provider_id, slot_date, is_booked);

CREATE INDEX IF NOT EXISTS idx_appointments_teams_sync 
ON public.appointments(is_synced_to_teams, appointment_date);

-- Add comment for documentation
COMMENT ON TABLE public.provider_availability_slots IS 'Stores real-time provider availability slots for appointment booking';
COMMENT ON TABLE public.teams_integration_settings IS 'Stores Microsoft Teams integration credentials and settings for providers';