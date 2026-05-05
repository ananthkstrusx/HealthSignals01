
-- Create the ECG images storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('ecg_images', 'ecg_images', true)
ON CONFLICT (id) DO NOTHING;

-- Create storage policies for the ecg_images bucket
CREATE POLICY "Allow authenticated users to upload ECG images" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'ecg_images' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Allow authenticated users to view ECG images" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'ecg_images' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Allow users to update their own ECG images" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'ecg_images' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Allow users to delete their own ECG images" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'ecg_images' 
  AND auth.role() = 'authenticated'
);
