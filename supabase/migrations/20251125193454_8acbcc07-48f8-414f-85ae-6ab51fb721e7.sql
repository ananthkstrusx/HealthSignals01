-- Add faith column to senior_patient_profiles table
ALTER TABLE senior_patient_profiles ADD COLUMN IF NOT EXISTS faith TEXT;

-- Add check constraint for valid faith values
ALTER TABLE senior_patient_profiles ADD CONSTRAINT senior_patient_profiles_faith_check 
  CHECK (faith IN ('islam', 'christianity', 'hinduism', 'buddhism', 'judaism', 'sikhism', 'other', 'prefer_not_to_say') OR faith IS NULL);

-- Add comment for documentation
COMMENT ON COLUMN senior_patient_profiles.faith IS 'Optional faith/religious affiliation for culturally appropriate health nudges';