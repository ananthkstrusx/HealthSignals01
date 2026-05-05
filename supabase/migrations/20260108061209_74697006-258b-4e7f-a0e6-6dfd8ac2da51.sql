-- Add facial biometric columns to vitalfusion_dev_profiles
ALTER TABLE vitalfusion_dev_profiles
ADD COLUMN IF NOT EXISTS facial_embedding TEXT,
ADD COLUMN IF NOT EXISTS facial_thumbnail TEXT,
ADD COLUMN IF NOT EXISTS facial_enrolled_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS last_facial_match_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS last_facial_match_score REAL;