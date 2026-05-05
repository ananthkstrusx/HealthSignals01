
-- Create storage bucket for facial recordings
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'facial-recordings',
  'facial-recordings',
  false,
  104857600, -- 100MB limit
  ARRAY['video/webm', 'video/mp4', 'video/quicktime']
);

-- Create RLS policies for the facial-recordings bucket
CREATE POLICY "Users can upload their own facial recordings"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'facial-recordings' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view their own facial recordings"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'facial-recordings' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own facial recordings"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'facial-recordings' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Update facial_video_data table to ensure user_id exists and add proper columns
ALTER TABLE public.facial_video_data 
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);

ALTER TABLE public.facial_video_data 
ADD COLUMN IF NOT EXISTS video_url text,
ADD COLUMN IF NOT EXISTS file_size bigint,
ADD COLUMN IF NOT EXISTS recording_duration integer DEFAULT 120, -- 2 minutes in seconds
ADD COLUMN IF NOT EXISTS mime_type text DEFAULT 'video/webm';

-- Create index on user_id for better performance
CREATE INDEX IF NOT EXISTS idx_facial_video_data_user_id ON public.facial_video_data(user_id);

-- Update RLS policies for facial_video_data
DROP POLICY IF EXISTS "Users can view their own facial video data" ON public.facial_video_data;
DROP POLICY IF EXISTS "Users can insert their own facial video data" ON public.facial_video_data;
DROP POLICY IF EXISTS "Users can update their own facial video data" ON public.facial_video_data;

CREATE POLICY "Users can view their own facial video data"
ON public.facial_video_data FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own facial video data"
ON public.facial_video_data FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own facial video data"
ON public.facial_video_data FOR UPDATE
USING (auth.uid() = user_id);
