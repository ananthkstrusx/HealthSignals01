-- Fix search_path security warnings for the functions created in previous migration

-- Fix queue_lab_reconciliation function
CREATE OR REPLACE FUNCTION queue_lab_reconciliation()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert or update reconciliation queue entry
  INSERT INTO public.lab_reconciliation_queue (user_id, triggered_by, triggered_at, status)
  VALUES (NEW.user_id, TG_TABLE_NAME, NOW(), 'pending')
  ON CONFLICT (user_id) DO UPDATE SET 
    triggered_at = NOW(),
    triggered_by = TG_TABLE_NAME,
    status = 'pending';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Fix update_clinical_lab_baseline_timestamp function
CREATE OR REPLACE FUNCTION update_clinical_lab_baseline_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;