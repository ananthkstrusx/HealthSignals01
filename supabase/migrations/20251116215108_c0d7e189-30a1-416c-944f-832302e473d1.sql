-- Senior Care Hub - Messages, Health Updates, and Communication Logs

-- Table for care messages (health updates, wellness messages, general communication)
CREATE TABLE IF NOT EXISTS public.senior_care_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('senior', 'family', 'caregiver', 'physician', 'nurse', 'system')),
  recipient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_type TEXT NOT NULL CHECK (recipient_type IN ('senior', 'family', 'caregiver', 'physician', 'nurse')),
  message_type TEXT NOT NULL CHECK (message_type IN ('general', 'health_update', 'wellness', 'medication', 'appointment', 'emergency')),
  subject TEXT,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ
);

-- Table for video/voice communication logs
CREATE TABLE IF NOT EXISTS public.senior_communication_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  initiator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  participant_ids UUID[] NOT NULL,
  communication_type TEXT NOT NULL CHECK (communication_type IN ('video_call', 'voice_call', 'message')),
  status TEXT NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'ongoing', 'completed', 'missed', 'declined', 'failed')),
  duration_seconds INTEGER,
  call_quality_rating INTEGER CHECK (call_quality_rating BETWEEN 1 AND 5),
  notes TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table for personalized wellness messages and nudges
CREATE TABLE IF NOT EXISTS public.senior_wellness_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message_title TEXT NOT NULL,
  message_content TEXT NOT NULL,
  wellness_category TEXT NOT NULL CHECK (wellness_category IN ('physical', 'mental', 'social', 'spiritual', 'medication', 'nutrition')),
  personalization_factors JSONB DEFAULT '{}'::jsonb,
  cultural_context TEXT,
  faith_based_content BOOLEAN DEFAULT false,
  delivery_schedule TEXT CHECK (delivery_schedule IN ('immediate', 'morning', 'afternoon', 'evening', 'custom')),
  scheduled_for TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  user_response TEXT,
  effectiveness_rating INTEGER CHECK (effectiveness_rating BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table for health update notifications to family
CREATE TABLE IF NOT EXISTS public.senior_health_updates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  update_type TEXT NOT NULL CHECK (update_type IN ('vitals', 'medication', 'appointment', 'alert', 'milestone', 'general')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),
  vitals_data JSONB,
  biomarkers_data JSONB,
  related_to_ids UUID[],
  notify_family BOOLEAN DEFAULT true,
  notify_caregivers BOOLEAN DEFAULT true,
  auto_generated BOOLEAN DEFAULT false,
  acknowledged_by UUID[],
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.senior_care_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.senior_communication_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.senior_wellness_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.senior_health_updates ENABLE ROW LEVEL SECURITY;

-- RLS Policies for senior_care_messages
CREATE POLICY "Users can view their own messages"
  ON public.senior_care_messages FOR SELECT
  USING (auth.uid() = sender_id OR auth.uid() = recipient_id OR auth.uid() = senior_id);

CREATE POLICY "Users can send messages"
  ON public.senior_care_messages FOR INSERT
  WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Recipients can mark messages as read"
  ON public.senior_care_messages FOR UPDATE
  USING (auth.uid() = recipient_id);

-- RLS Policies for senior_communication_logs
CREATE POLICY "Users can view their communication logs"
  ON public.senior_communication_logs FOR SELECT
  USING (auth.uid() = senior_id OR auth.uid() = initiator_id OR auth.uid() = ANY(participant_ids));

CREATE POLICY "Users can create communication logs"
  ON public.senior_communication_logs FOR INSERT
  WITH CHECK (auth.uid() = initiator_id);

CREATE POLICY "Participants can update communication logs"
  ON public.senior_communication_logs FOR UPDATE
  USING (auth.uid() = initiator_id OR auth.uid() = ANY(participant_ids));

-- RLS Policies for senior_wellness_messages
CREATE POLICY "Seniors can view their wellness messages"
  ON public.senior_wellness_messages FOR SELECT
  USING (auth.uid() = senior_id);

CREATE POLICY "System can create wellness messages"
  ON public.senior_wellness_messages FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Seniors can update their wellness messages"
  ON public.senior_wellness_messages FOR UPDATE
  USING (auth.uid() = senior_id);

-- RLS Policies for senior_health_updates
CREATE POLICY "Seniors and authorized users can view health updates"
  ON public.senior_health_updates FOR SELECT
  USING (
    auth.uid() = senior_id OR
    EXISTS (
      SELECT 1 FROM public.caregiver_seniors cs
      WHERE cs.senior_id = senior_health_updates.senior_id
      AND cs.caregiver_id = auth.uid()
      AND cs.status = 'active'
      AND cs.consent_status = 'approved'
    )
  );

CREATE POLICY "System and caregivers can create health updates"
  ON public.senior_health_updates FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.caregiver_seniors cs
      WHERE cs.senior_id = senior_health_updates.senior_id
      AND cs.caregiver_id = auth.uid()
      AND cs.status = 'active'
    ) OR
    auth.uid() = senior_id
  );

-- Indexes for performance
CREATE INDEX idx_senior_care_messages_senior ON public.senior_care_messages(senior_id, created_at DESC);
CREATE INDEX idx_senior_care_messages_recipient ON public.senior_care_messages(recipient_id, is_read, created_at DESC);
CREATE INDEX idx_senior_care_messages_sender ON public.senior_care_messages(sender_id, created_at DESC);
CREATE INDEX idx_senior_care_messages_type ON public.senior_care_messages(message_type, created_at DESC);

CREATE INDEX idx_senior_communication_logs_senior ON public.senior_communication_logs(senior_id, started_at DESC);
CREATE INDEX idx_senior_communication_logs_status ON public.senior_communication_logs(status, started_at DESC);

CREATE INDEX idx_senior_wellness_messages_senior ON public.senior_wellness_messages(senior_id, scheduled_for);
CREATE INDEX idx_senior_wellness_messages_read ON public.senior_wellness_messages(senior_id, is_read);

CREATE INDEX idx_senior_health_updates_senior ON public.senior_health_updates(senior_id, created_at DESC);
CREATE INDEX idx_senior_health_updates_severity ON public.senior_health_updates(severity, created_at DESC);

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION public.update_senior_care_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_senior_care_messages_updated_at
  BEFORE UPDATE ON public.senior_care_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.update_senior_care_timestamp();

CREATE TRIGGER update_senior_communication_logs_updated_at
  BEFORE UPDATE ON public.senior_communication_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_senior_care_timestamp();

CREATE TRIGGER update_senior_wellness_messages_updated_at
  BEFORE UPDATE ON public.senior_wellness_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.update_senior_care_timestamp();

CREATE TRIGGER update_senior_health_updates_updated_at
  BEFORE UPDATE ON public.senior_health_updates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_senior_care_timestamp();