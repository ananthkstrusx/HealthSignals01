-- Add onboarding tracking to profiles consent JSONB column
-- This migration ensures the consent column can track onboarding acceptance
-- No structural changes needed since profiles.consent already exists as JSONB

-- Add a helpful comment to document the onboarding structure
COMMENT ON COLUMN public.profiles.consent IS 'Stores user consent data including onboarding acceptance. Structure: { onboarding: { terms_accepted: bool, terms_accepted_at: timestamp, privacy_consent_accepted: bool, privacy_consent_accepted_at: timestamp, medical_disclaimer_acknowledged: bool, medical_disclaimer_acknowledged_at: timestamp, onboarding_completed: bool, onboarding_completed_at: timestamp, onboarding_version: string } }';