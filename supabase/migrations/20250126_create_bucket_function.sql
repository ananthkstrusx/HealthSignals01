
-- Create a function to create the avatar bucket if it doesn't exist
CREATE OR REPLACE FUNCTION create_avatar_bucket()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Insert the bucket if it doesn't exist
  INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  VALUES (
    'user-avatars',
    'user-avatars', 
    true,
    5242880, -- 5MB limit
    ARRAY['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp']
  ) ON CONFLICT (id) DO NOTHING;
END;
$$;
