-- Add profile links to biometric_devices for patient binding
ALTER TABLE biometric_devices 
ADD COLUMN IF NOT EXISTS profile_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS vitalfusion_dev_profile_id UUID REFERENCES vitalfusion_dev_profiles(id) ON DELETE SET NULL;

-- Add biometric enrollment tracking to vitalfusion_dev_profiles
ALTER TABLE vitalfusion_dev_profiles
ADD COLUMN IF NOT EXISTS biometric_device_id UUID,
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ;

-- Add foreign key constraint separately to handle existing data
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'vitalfusion_dev_profiles_biometric_device_id_fkey'
  ) THEN
    ALTER TABLE vitalfusion_dev_profiles
    ADD CONSTRAINT vitalfusion_dev_profiles_biometric_device_id_fkey
    FOREIGN KEY (biometric_device_id) REFERENCES biometric_devices(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Index for fast device fingerprint lookup
CREATE INDEX IF NOT EXISTS idx_biometric_devices_fingerprint 
ON biometric_devices(device_fingerprint) WHERE device_fingerprint IS NOT NULL;

-- Index for fast profile lookup by user_id
CREATE INDEX IF NOT EXISTS idx_biometric_devices_vf_profile 
ON biometric_devices(vitalfusion_dev_profile_id) WHERE vitalfusion_dev_profile_id IS NOT NULL;

-- RLS policies for the new columns
DROP POLICY IF EXISTS "Users can update own biometric device profile link" ON biometric_devices;
CREATE POLICY "Users can update own biometric device profile link"
ON biometric_devices
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);