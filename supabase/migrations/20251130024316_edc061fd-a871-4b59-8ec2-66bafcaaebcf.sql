-- Add device_fingerprint column to biometric_devices table
-- This stores the hardware/software fingerprint for enhanced device recognition

ALTER TABLE biometric_devices 
ADD COLUMN IF NOT EXISTS device_fingerprint TEXT;

-- Add index for fingerprint lookups
CREATE INDEX IF NOT EXISTS idx_biometric_devices_fingerprint 
ON biometric_devices(device_fingerprint);

-- Add comment
COMMENT ON COLUMN biometric_devices.device_fingerprint IS 'Hashed device fingerprint for persistent device recognition across browser data clearing';
