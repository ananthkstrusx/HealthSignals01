-- Create care_messages table for communication
CREATE TABLE IF NOT EXISTS public.care_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create senior_consent_management table
CREATE TABLE IF NOT EXISTS public.senior_consent_management (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  caregiver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  consent_status TEXT DEFAULT 'pending' CHECK (consent_status IN ('pending', 'approved', 'denied', 'revoked')),
  access_level TEXT DEFAULT 'basic' CHECK (access_level IN ('basic', 'standard', 'full')),
  data_categories TEXT[] DEFAULT ARRAY['demographics', 'vitals'],
  approved_at TIMESTAMP WITH TIME ZONE,
  revoked_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(senior_id, caregiver_id)
);

-- Enable RLS
ALTER TABLE public.care_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.senior_consent_management ENABLE ROW LEVEL SECURITY;

-- RLS Policies for care_messages
CREATE POLICY "Users can view their own messages"
  ON public.care_messages FOR SELECT
  USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

CREATE POLICY "Users can send messages"
  ON public.care_messages FOR INSERT
  WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Recipients can update read status"
  ON public.care_messages FOR UPDATE
  USING (auth.uid() = recipient_id);

-- RLS Policies for senior_consent_management
CREATE POLICY "Seniors can view their consent records"
  ON public.senior_consent_management FOR SELECT
  USING (auth.uid() = senior_id);

CREATE POLICY "Caregivers can view their consent requests"
  ON public.senior_consent_management FOR SELECT
  USING (auth.uid() = caregiver_id);

CREATE POLICY "Caregivers can create consent requests"
  ON public.senior_consent_management FOR INSERT
  WITH CHECK (auth.uid() = caregiver_id);

CREATE POLICY "Seniors can manage their consent"
  ON public.senior_consent_management FOR UPDATE
  USING (auth.uid() = senior_id);

-- Create indexes
CREATE INDEX idx_care_messages_sender ON public.care_messages(sender_id);
CREATE INDEX idx_care_messages_recipient ON public.care_messages(recipient_id);
CREATE INDEX idx_care_messages_created ON public.care_messages(created_at DESC);
CREATE INDEX idx_senior_consent_senior ON public.senior_consent_management(senior_id);
CREATE INDEX idx_senior_consent_caregiver ON public.senior_consent_management(caregiver_id);

-- Create triggers for updated_at
CREATE TRIGGER update_care_messages_updated_at
  BEFORE UPDATE ON public.care_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_senior_consent_updated_at
  BEFORE UPDATE ON public.senior_consent_management
  FOR EACH ROW
  EXECUTE FUNCTION public.update_modified_column();