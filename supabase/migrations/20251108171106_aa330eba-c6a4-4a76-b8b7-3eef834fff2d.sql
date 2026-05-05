-- Add foreign key constraint between profiles and organizations
-- First, update any invalid organization_id references to NULL
UPDATE profiles 
SET organization_id = NULL 
WHERE organization_id IS NOT NULL 
  AND NOT EXISTS (
    SELECT 1 FROM organizations WHERE organizations.id = profiles.organization_id
  );

-- Add the foreign key constraint
ALTER TABLE profiles
ADD CONSTRAINT profiles_organization_id_fkey
FOREIGN KEY (organization_id)
REFERENCES organizations(id)
ON DELETE SET NULL
ON UPDATE CASCADE;

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_profiles_organization_id 
ON profiles(organization_id);