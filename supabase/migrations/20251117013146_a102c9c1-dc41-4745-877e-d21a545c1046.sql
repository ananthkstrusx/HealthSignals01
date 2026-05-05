-- Fix permission error by updating foreign key to reference profiles instead of auth.users

-- Drop the existing foreign key constraint if it exists
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'senior_consent_management_assigned_doctor_id_fkey'
  ) THEN
    ALTER TABLE public.senior_consent_management 
      DROP CONSTRAINT senior_consent_management_assigned_doctor_id_fkey;
  END IF;
END $$;

-- Add new foreign key constraint to profiles table
ALTER TABLE public.senior_consent_management
  ADD CONSTRAINT senior_consent_management_assigned_doctor_id_fkey 
  FOREIGN KEY (assigned_doctor_id) 
  REFERENCES public.profiles(id) 
  ON DELETE SET NULL;

-- Add RLS policies for the views
DROP POLICY IF EXISTS "Users can view active seniors" ON public.senior_consent_management;
CREATE POLICY "Users can view active seniors"
  ON public.senior_consent_management FOR SELECT
  USING (
    auth.uid() = caregiver_id 
    OR auth.uid() = senior_id 
    OR auth.uid() = assigned_doctor_id
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('super_user', 'org_admin')
    )
  );

-- Ensure profiles table has proper index for the foreign key lookups
CREATE INDEX IF NOT EXISTS idx_profiles_id ON public.profiles(id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);