-- Create senior_family_members table
CREATE TABLE IF NOT EXISTS senior_family_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  family_member_name TEXT NOT NULL,
  relationship TEXT NOT NULL,
  contact_phone TEXT,
  contact_email TEXT,
  is_primary_contact BOOLEAN DEFAULT false,
  can_receive_alerts BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS for senior_family_members
ALTER TABLE senior_family_members ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist and recreate
DROP POLICY IF EXISTS "Caregivers can view family members of their patients" ON senior_family_members;
DROP POLICY IF EXISTS "Caregivers can insert family members for their patients" ON senior_family_members;
DROP POLICY IF EXISTS "Caregivers can update family members for their patients" ON senior_family_members;
DROP POLICY IF EXISTS "Caregivers can delete family members for their patients" ON senior_family_members;

-- Policy: Caregivers can view family members of their patients
CREATE POLICY "Caregivers can view family members of their patients"
  ON senior_family_members FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM senior_consent_management
      WHERE senior_consent_management.senior_id = senior_family_members.senior_id
      AND senior_consent_management.caregiver_id = auth.uid()
      AND senior_consent_management.consent_status = 'approved'
    )
    OR auth.uid() = senior_id
  );

-- Policy: Caregivers can insert family members for their patients
CREATE POLICY "Caregivers can insert family members for their patients"
  ON senior_family_members FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM senior_consent_management
      WHERE senior_consent_management.senior_id = senior_family_members.senior_id
      AND senior_consent_management.caregiver_id = auth.uid()
      AND senior_consent_management.consent_status = 'approved'
    )
  );

-- Policy: Caregivers can update family members for their patients
CREATE POLICY "Caregivers can update family members for their patients"
  ON senior_family_members FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM senior_consent_management
      WHERE senior_consent_management.senior_id = senior_family_members.senior_id
      AND senior_consent_management.caregiver_id = auth.uid()
      AND senior_consent_management.consent_status = 'approved'
    )
  );

-- Policy: Caregivers can delete family members for their patients
CREATE POLICY "Caregivers can delete family members for their patients"
  ON senior_family_members FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM senior_consent_management
      WHERE senior_consent_management.senior_id = senior_family_members.senior_id
      AND senior_consent_management.caregiver_id = auth.uid()
      AND senior_consent_management.consent_status = 'approved'
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_family_members_senior_id ON senior_family_members(senior_id);
CREATE INDEX IF NOT EXISTS idx_family_members_primary_contact ON senior_family_members(is_primary_contact);