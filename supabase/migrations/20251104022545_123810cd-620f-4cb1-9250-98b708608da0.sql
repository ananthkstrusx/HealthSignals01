-- Allow pending senior enrollments without requiring an existing senior_id
-- Make senior_id nullable to support out-of-band invitations

ALTER TABLE public.senior_consent_management
  ALTER COLUMN senior_id DROP NOT NULL;

-- Add a constraint to ensure either senior_id exists OR contact info is provided
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_senior_id_or_contact'
  ) THEN
    ALTER TABLE public.senior_consent_management
      ADD CONSTRAINT chk_senior_id_or_contact
      CHECK (
        senior_id IS NOT NULL 
        OR (senior_contact_email IS NOT NULL OR senior_contact_phone IS NOT NULL)
      );
  END IF;
END $$;

-- Add index for pending invitations lookup
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'idx_scm_pending_invites'
  ) THEN
    CREATE INDEX idx_scm_pending_invites ON public.senior_consent_management (senior_contact_email, senior_contact_phone)
      WHERE senior_id IS NULL AND consent_status = 'pending';
  END IF;
END $$;