-- Add relationship_type column to senior_consent_management

ALTER TABLE public.senior_consent_management
  ADD COLUMN IF NOT EXISTS relationship_type VARCHAR(50);