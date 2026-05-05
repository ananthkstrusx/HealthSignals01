-- Allow organization-level reports by making patient_id optional and enforcing validation via trigger

-- 1) Make patient_id nullable
ALTER TABLE public.agentic_reports
  ALTER COLUMN patient_id DROP NOT NULL;

-- 2) Create validation function to ensure at least one target (patient or organization)
CREATE OR REPLACE FUNCTION public.validate_agentic_reports_target()
RETURNS trigger AS $$
BEGIN
  IF NEW.patient_id IS NULL AND NEW.organization_id IS NULL THEN
    RAISE EXCEPTION 'agentic_reports requires either patient_id or organization_id';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 3) Create trigger to enforce validation on INSERT/UPDATE
DROP TRIGGER IF EXISTS trg_validate_agentic_reports_target ON public.agentic_reports;
CREATE TRIGGER trg_validate_agentic_reports_target
BEFORE INSERT OR UPDATE ON public.agentic_reports
FOR EACH ROW
EXECUTE FUNCTION public.validate_agentic_reports_target();