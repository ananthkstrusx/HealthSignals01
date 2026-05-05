
-- Create storage bucket for cognitive assessment files
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'cognitive-assessments',
  'cognitive-assessments',
  false,
  52428800, -- 50MB limit
  ARRAY[
    'audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/m4a',
    'video/mp4', 'video/quicktime', 'video/webm', 'video/avi'
  ]
) ON CONFLICT (id) DO NOTHING;

-- Create storage policies for cognitive assessments
CREATE POLICY "Users can upload their own cognitive files"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'cognitive-assessments' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can view their own cognitive files"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'cognitive-assessments' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can update their own cognitive files"
  ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'cognitive-assessments' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their own cognitive files"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'cognitive-assessments' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );
