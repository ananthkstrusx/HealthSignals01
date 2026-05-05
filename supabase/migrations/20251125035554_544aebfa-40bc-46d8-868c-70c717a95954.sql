-- Fix medication_compliance foreign key constraints
-- Remove FK constraint on senior_id since seniors are not auth users

-- 1. Drop the foreign key constraint on senior_id
ALTER TABLE public.medication_compliance
DROP CONSTRAINT IF EXISTS medication_compliance_senior_id_fkey;

-- 2. Drop the foreign key constraint on confirmed_by if it exists
ALTER TABLE public.medication_compliance
DROP CONSTRAINT IF EXISTS medication_compliance_confirmed_by_fkey;

-- 3. Add foreign key for confirmed_by to reference auth.users
-- (The person confirming should be a real user with an account)
ALTER TABLE public.medication_compliance
ADD CONSTRAINT medication_compliance_confirmed_by_fkey 
FOREIGN KEY (confirmed_by) 
REFERENCES auth.users(id) 
ON DELETE SET NULL;

-- 4. Add check to ensure medication_id references valid medication
ALTER TABLE public.medication_compliance
DROP CONSTRAINT IF EXISTS medication_compliance_medication_id_fkey;

ALTER TABLE public.medication_compliance
ADD CONSTRAINT medication_compliance_medication_id_fkey 
FOREIGN KEY (medication_id) 
REFERENCES public.senior_medications(id) 
ON DELETE CASCADE;