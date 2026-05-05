-- Add mandatory location and timezone fields to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS city TEXT,
ADD COLUMN IF NOT EXISTS state TEXT,
ADD COLUMN IF NOT EXISTS country TEXT,
ADD COLUMN IF NOT EXISTS timezone TEXT;

-- Add comments for documentation
COMMENT ON COLUMN public.profiles.city IS 'User city for contact purposes';
COMMENT ON COLUMN public.profiles.state IS 'User state/province for contact purposes';
COMMENT ON COLUMN public.profiles.country IS 'User country for contact purposes';
COMMENT ON COLUMN public.profiles.timezone IS 'User timezone (e.g., America/New_York)';

-- Create index for common queries
CREATE INDEX IF NOT EXISTS idx_profiles_country ON public.profiles(country);
CREATE INDEX IF NOT EXISTS idx_profiles_state ON public.profiles(state);