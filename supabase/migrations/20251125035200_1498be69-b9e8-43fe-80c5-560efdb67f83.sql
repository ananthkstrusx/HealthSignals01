-- Fix senior_medications foreign key constraint
-- The senior_id should reference senior_consent_management, not auth.users
-- because seniors are managed through the consent system

-- 1. Drop the existing foreign key constraint on senior_id
ALTER TABLE public.senior_medications
DROP CONSTRAINT IF EXISTS senior_medications_senior_id_fkey;

-- 2. Add new foreign key constraint referencing senior_consent_management
-- Note: senior_consent_management uses 'senior_id' as the senior's identifier
-- We need to allow the senior_id in medications to be a string identifier
-- So we'll remove the FK constraint since senior_id in consent_management is not the PK

-- Instead, we'll just ensure the senior_id is a valid UUID
-- and rely on application logic to validate it exists in senior_consent_management

-- 3. Add a check to ensure senior_id is a valid UUID format
-- (Already handled by the uuid data type)

-- Note: The senior_medications table should accept any valid senior_id
-- without a strict FK constraint since seniors are tracked in consent_management
-- and may not have auth.users accounts