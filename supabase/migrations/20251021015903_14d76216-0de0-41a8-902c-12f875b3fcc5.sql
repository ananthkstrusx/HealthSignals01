-- Create storage bucket for neuropsych recordings
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'neuropsych-recordings',
  'neuropsych-recordings',
  true,
  10485760, -- 10MB limit
  ARRAY['audio/webm', 'audio/wav', 'audio/mp3', 'audio/m4a', 'audio/mpeg']
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for audio recordings
CREATE POLICY "Users can upload their own recordings"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'neuropsych-recordings' AND
    (storage.foldername(name))[1] = 'speech-recordings' AND
    (storage.foldername(name))[2] = auth.uid()::text
  );

CREATE POLICY "Users can view their own recordings"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'neuropsych-recordings' AND
    (storage.foldername(name))[1] = 'speech-recordings' AND
    (storage.foldername(name))[2] = auth.uid()::text
  );

CREATE POLICY "Users can delete their own recordings"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'neuropsych-recordings' AND
    (storage.foldername(name))[1] = 'speech-recordings' AND
    (storage.foldername(name))[2] = auth.uid()::text
  );

CREATE POLICY "Public access to approved recordings"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'neuropsych-recordings');