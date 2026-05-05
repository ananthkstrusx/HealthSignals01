-- SECURITY FIX Part 1: Add ml_researcher role to enum
-- This must be in a separate transaction from using the value

DO $$ 
BEGIN
  -- Check if the value already exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum 
    WHERE enumlabel = 'ml_researcher' 
    AND enumtypid = 'user_role'::regtype
  ) THEN
    ALTER TYPE user_role ADD VALUE 'ml_researcher';
  END IF;
END $$;