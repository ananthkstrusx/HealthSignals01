-- Create table for scan biometric preferences
-- Stores user's choice to enable/skip biometric verification before scans

CREATE TABLE public.scan_biometric_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  biometric_enabled BOOLEAN DEFAULT false,
  biometric_verified_at TIMESTAMPTZ,
  device_fingerprint TEXT,
  verification_method TEXT DEFAULT 'none', -- 'biometric', 'sms_otp', 'none'
  skip_count INTEGER DEFAULT 0,
  last_skip_at TIMESTAMPTZ,
  remember_choice BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_user_device UNIQUE (user_id, device_fingerprint)
);

-- Enable Row Level Security
ALTER TABLE public.scan_biometric_preferences ENABLE ROW LEVEL SECURITY;

-- Users can only access their own preferences
CREATE POLICY "Users can view own scan biometric preferences"
  ON public.scan_biometric_preferences FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own scan biometric preferences"
  ON public.scan_biometric_preferences FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own scan biometric preferences"
  ON public.scan_biometric_preferences FOR UPDATE
  USING (auth.uid() = user_id);

-- Create index for faster lookups
CREATE INDEX idx_scan_biometric_preferences_user_device 
  ON public.scan_biometric_preferences(user_id, device_fingerprint);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_scan_biometric_preferences_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_scan_biometric_preferences_updated_at
  BEFORE UPDATE ON public.scan_biometric_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.update_scan_biometric_preferences_updated_at();