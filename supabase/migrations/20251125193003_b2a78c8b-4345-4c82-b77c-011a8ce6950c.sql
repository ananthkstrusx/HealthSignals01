-- Add faith column to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS faith TEXT[];

-- Add comment for documentation
COMMENT ON COLUMN profiles.faith IS 'Optional array of faith/religious affiliations selected by the user';