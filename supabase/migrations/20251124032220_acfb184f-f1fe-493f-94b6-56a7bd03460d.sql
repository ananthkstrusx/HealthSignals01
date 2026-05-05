-- Add emergency contact configuration to profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS emergency_number VARCHAR(20) DEFAULT '911',
ADD COLUMN IF NOT EXISTS emergency_country_code VARCHAR(5) DEFAULT '+1';

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_profiles_emergency ON public.profiles(emergency_number);

COMMENT ON COLUMN public.profiles.emergency_number IS 'Configurable emergency number based on country/city (e.g., 911, 999, 112)';
COMMENT ON COLUMN public.profiles.emergency_country_code IS 'Country code for emergency number (e.g., +1, +44, +60)';
