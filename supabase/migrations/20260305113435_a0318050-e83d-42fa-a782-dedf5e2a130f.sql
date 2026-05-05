
-- 1. Drop the broken FK referencing medical_teams
ALTER TABLE public.patient_medical_team_consents 
  DROP CONSTRAINT patient_medical_team_consents_medical_team_member_id_fkey;

-- 2. Add correct FK referencing auth.users
ALTER TABLE public.patient_medical_team_consents 
  ADD CONSTRAINT patient_medical_team_consents_medical_team_member_id_fkey 
  FOREIGN KEY (medical_team_member_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 3. Add unique constraint for proper upsert behavior
ALTER TABLE public.patient_medical_team_consents
  ADD CONSTRAINT patient_medical_team_consents_patient_member_service_unique
  UNIQUE (patient_id, medical_team_member_id, ai_service_key);

-- 4. Add RLS policy so grantees can see consents granted TO them
CREATE POLICY "Grantees can view consents granted to them"
  ON public.patient_medical_team_consents
  FOR SELECT
  TO authenticated
  USING (auth.uid() = medical_team_member_id);
