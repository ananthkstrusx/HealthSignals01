-- Add contact + consent metadata to support in-app approvals
-- Safe, idempotent migration using IF NOT EXISTS

-- 1) Extend consent table for out-of-band invitations
ALTER TABLE public.senior_consent_management
  ADD COLUMN IF NOT EXISTS senior_contact_email text,
  ADD COLUMN IF NOT EXISTS senior_contact_phone text,
  ADD COLUMN IF NOT EXISTS senior_name text,
  ADD COLUMN IF NOT EXISTS consent_channel text CHECK (consent_channel IN ('app','sms','email')) DEFAULT 'app',
  ADD COLUMN IF NOT EXISTS consent_token text;

-- 2) Indexes for quick lookups and uniqueness where appropriate
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'idx_scm_contact_email'
  ) THEN
    CREATE INDEX idx_scm_contact_email ON public.senior_consent_management (senior_contact_email);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'idx_scm_contact_phone'
  ) THEN
    CREATE INDEX idx_scm_contact_phone ON public.senior_consent_management (senior_contact_phone);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'uq_scm_consent_token'
  ) THEN
    CREATE UNIQUE INDEX uq_scm_consent_token ON public.senior_consent_management (consent_token);
  END IF;
END $$;

-- 3) Optional: create a lightweight view for audit purposes (immutable ledger is the base table with RLS)
-- Skipped here to avoid duplicating data; existing table already serves as ledger via append/update semantics.

-- NOTE: RLS policies remain enforced on the base table; adding columns does not change policy semantics.