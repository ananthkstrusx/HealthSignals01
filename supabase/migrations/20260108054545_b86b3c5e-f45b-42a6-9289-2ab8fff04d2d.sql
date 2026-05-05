-- Add credential_id and biometric_enrolled_at to vitalfusion_dev_profiles
ALTER TABLE vitalfusion_dev_profiles
ADD COLUMN IF NOT EXISTS credential_id TEXT,
ADD COLUMN IF NOT EXISTS biometric_enrolled_at TIMESTAMPTZ;