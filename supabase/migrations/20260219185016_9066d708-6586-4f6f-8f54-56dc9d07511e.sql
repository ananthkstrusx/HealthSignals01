
-- 1. Add column
ALTER TABLE clinical_oversight_validations
  ADD COLUMN organization_id uuid REFERENCES organizations(id);

-- 2. Backfill existing records
UPDATE clinical_oversight_validations v
SET organization_id = p.organization_id
FROM profiles p
WHERE v.user_id = p.id AND v.organization_id IS NULL;

-- 3. Auto-populate trigger for new inserts
CREATE OR REPLACE FUNCTION set_validation_org_id()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.organization_id IS NULL THEN
    SELECT organization_id INTO NEW.organization_id
    FROM profiles WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_set_validation_org_id
  BEFORE INSERT ON clinical_oversight_validations
  FOR EACH ROW EXECUTE FUNCTION set_validation_org_id();

-- 4. Index for filtered queries
CREATE INDEX idx_cov_org_id ON clinical_oversight_validations(organization_id);
