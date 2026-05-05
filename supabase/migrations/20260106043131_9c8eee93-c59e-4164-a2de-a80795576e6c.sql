-- Create emotional_connect_clips table for voice/video messages between seniors and family
CREATE TABLE public.emotional_connect_clips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('senior', 'family')),
  clip_type TEXT NOT NULL CHECK (clip_type IN ('voice', 'video')),
  storage_path TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL CHECK (duration_seconds > 0 AND duration_seconds <= 180),
  thumbnail_path TEXT,
  caption TEXT,
  is_viewed BOOLEAN DEFAULT false,
  viewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for efficient queries
CREATE INDEX idx_emotional_clips_recipient ON emotional_connect_clips(recipient_id, created_at DESC);
CREATE INDEX idx_emotional_clips_sender ON emotional_connect_clips(sender_id, created_at DESC);
CREATE INDEX idx_emotional_clips_unviewed ON emotional_connect_clips(recipient_id, is_viewed) WHERE is_viewed = false;

-- Enable RLS
ALTER TABLE public.emotional_connect_clips ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view clips sent to them or by them"
  ON emotional_connect_clips FOR SELECT
  TO authenticated
  USING (sender_id = auth.uid() OR recipient_id = auth.uid());

CREATE POLICY "Users can send clips"
  ON emotional_connect_clips FOR INSERT
  TO authenticated
  WITH CHECK (sender_id = auth.uid());

CREATE POLICY "Recipients can mark clips as viewed"
  ON emotional_connect_clips FOR UPDATE
  TO authenticated
  USING (recipient_id = auth.uid());

CREATE POLICY "Senders can delete their own clips"
  ON emotional_connect_clips FOR DELETE
  TO authenticated
  USING (sender_id = auth.uid());

-- Create storage bucket for emotional connect clips
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'emotional-connect',
  'emotional-connect',
  false,
  52428800,
  ARRAY['audio/webm', 'video/webm', 'audio/mp4', 'video/mp4', 'audio/mpeg', 'image/jpeg', 'image/png']::text[]
);

-- Storage RLS policies for emotional-connect bucket
CREATE POLICY "Users can upload their own clips"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'emotional-connect' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can view clips they sent or received"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'emotional-connect' AND
    (
      (storage.foldername(name))[1] = auth.uid()::text
      OR EXISTS (
        SELECT 1 FROM emotional_connect_clips
        WHERE storage_path = name
        AND (sender_id = auth.uid() OR recipient_id = auth.uid())
      )
    )
  );

CREATE POLICY "Users can delete their own uploaded clips"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'emotional-connect' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Trigger for updated_at
CREATE TRIGGER update_emotional_connect_clips_updated_at
  BEFORE UPDATE ON emotional_connect_clips
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();