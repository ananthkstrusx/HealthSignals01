-- Add identity verification fields to vitalfusion_dev_profiles
ALTER TABLE vitalfusion_dev_profiles
ADD COLUMN IF NOT EXISTS identity_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS identity_document_type TEXT,
ADD COLUMN IF NOT EXISTS identity_document_masked TEXT,
ADD COLUMN IF NOT EXISTS identity_verified_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS identity_region TEXT;