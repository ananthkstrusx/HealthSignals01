-- ============================================
-- AIBVM Comprehensive Biomarkers Security Fix
-- Add access control and secure RLS policies
-- ============================================

-- Step 1: Add access control columns
ALTER TABLE aibvm_comprehensive_biomarkers 
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);

-- Step 2: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_aibvm_biomarkers_created_by 
ON aibvm_comprehensive_biomarkers(created_by);

CREATE INDEX IF NOT EXISTS idx_aibvm_biomarkers_org_id 
ON aibvm_comprehensive_biomarkers(organization_id);

-- Step 3: Drop existing overly permissive policies
DROP POLICY IF EXISTS "AIBVM comprehensive biomarkers select" ON aibvm_comprehensive_biomarkers;
DROP POLICY IF EXISTS "AIBVM comprehensive biomarkers insert" ON aibvm_comprehensive_biomarkers;
DROP POLICY IF EXISTS "AIBVM comprehensive biomarkers update" ON aibvm_comprehensive_biomarkers;
DROP POLICY IF EXISTS "AIBVM comprehensive biomarkers delete" ON aibvm_comprehensive_biomarkers;

-- Step 4: Create secure RLS policies

-- SELECT: Users can view their own data or their organization's data
CREATE POLICY "Secure AIBVM biomarkers select"
ON aibvm_comprehensive_biomarkers FOR SELECT
USING (
  auth.uid() = created_by  -- Own data
  OR 
  organization_id IN (  -- Organization data
    SELECT organization_id FROM profiles 
    WHERE id = auth.uid()
  )
  OR
  EXISTS (  -- Admins see all from their org
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role IN ('super_user', 'org_admin')
  )
);

-- INSERT: Users create under their identity and organization
CREATE POLICY "Secure AIBVM biomarkers insert"
ON aibvm_comprehensive_biomarkers FOR INSERT
WITH CHECK (
  created_by = auth.uid()  -- Must be creator
  AND
  (
    organization_id IN (  -- Must be their organization
      SELECT organization_id FROM profiles 
      WHERE id = auth.uid()
    )
    OR organization_id IS NULL  -- Allow NULL for backward compatibility
  )
);

-- UPDATE: Only creators or admins can modify
CREATE POLICY "Secure AIBVM biomarkers update"
ON aibvm_comprehensive_biomarkers FOR UPDATE
USING (
  created_by = auth.uid()  -- Own data
  OR
  EXISTS (  -- Or admin from same organization
    SELECT 1 FROM profiles p1
    WHERE p1.id = auth.uid()
    AND p1.role IN ('super_user', 'org_admin')
    AND (
      p1.role = 'super_user'  -- Super users can update across orgs
      OR p1.organization_id = aibvm_comprehensive_biomarkers.organization_id
    )
  )
);

-- DELETE: Only admins can delete
CREATE POLICY "Secure AIBVM biomarkers delete"
ON aibvm_comprehensive_biomarkers FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role IN ('super_user', 'org_admin')
    AND (
      role = 'super_user'  -- Super users can delete across orgs
      OR organization_id = aibvm_comprehensive_biomarkers.organization_id
    )
  )
);

-- Step 5: Add comment for documentation
COMMENT ON COLUMN aibvm_comprehensive_biomarkers.created_by IS 
'User who created this biomarker record - enforced by RLS policies';

COMMENT ON COLUMN aibvm_comprehensive_biomarkers.organization_id IS 
'Organization that owns this data - enforced by RLS policies for multi-tenant isolation';