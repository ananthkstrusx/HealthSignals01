-- Create lab_trend_history table for historical lab value storage
-- This enables ML-based trend analysis and predictive forecasting

CREATE TABLE public.lab_trend_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parameter TEXT NOT NULL,
  value NUMERIC NOT NULL,
  unit TEXT NOT NULL,
  test_date DATE NOT NULL,
  source_table TEXT NOT NULL,
  source_record_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Allow multiple entries per parameter (historical tracking)
  UNIQUE(user_id, parameter, test_date, source_table)
);

-- Index for fast trend queries
CREATE INDEX idx_lab_trend_user_param_date ON lab_trend_history(user_id, parameter, test_date DESC);

-- Enable RLS
ALTER TABLE public.lab_trend_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Users can only access their own data
CREATE POLICY "Users can view their own lab trend history"
  ON lab_trend_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own lab trend history"
  ON lab_trend_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own lab trend history"
  ON lab_trend_history FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own lab trend history"
  ON lab_trend_history FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger to automatically populate lab_trend_history when laboratory_results are inserted
CREATE OR REPLACE FUNCTION public.populate_lab_trend_history()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_test_name TEXT;
  v_parameter TEXT;
BEGIN
  -- Get the test name
  SELECT name INTO v_test_name FROM laboratory_tests WHERE id = NEW.test_id;
  
  -- Map test name to parameter
  v_parameter := CASE 
    WHEN LOWER(v_test_name) IN ('hemoglobin', 'hb', 'haemoglobin') THEN 'HB'
    WHEN LOWER(v_test_name) LIKE '%glucose%' AND LOWER(v_test_name) NOT LIKE '%hemoglobin%' AND LOWER(v_test_name) NOT LIKE '%a1c%' THEN 'GLUCOSE'
    WHEN LOWER(v_test_name) LIKE '%hba1c%' OR LOWER(v_test_name) LIKE '%hemoglobin a1c%' OR LOWER(v_test_name) = 'a1c' THEN 'HBA1C'
    WHEN LOWER(v_test_name) LIKE '%cholesterol%' AND LOWER(v_test_name) NOT LIKE '%hdl%' AND LOWER(v_test_name) NOT LIKE '%ldl%' THEN 'CHOLESTEROL'
    WHEN LOWER(v_test_name) LIKE '%sodium%' OR LOWER(v_test_name) = 'na' THEN 'NA'
    WHEN LOWER(v_test_name) LIKE '%potassium%' OR LOWER(v_test_name) = 'k' THEN 'K'
    WHEN LOWER(v_test_name) LIKE '%chloride%' OR LOWER(v_test_name) = 'cl' THEN 'CL'
    WHEN LOWER(v_test_name) LIKE '%calcium%' AND LOWER(v_test_name) NOT LIKE '%ionized%' THEN 'CA'
    WHEN LOWER(v_test_name) LIKE '%magnesium%' OR LOWER(v_test_name) = 'mg' THEN 'MG'
    WHEN LOWER(v_test_name) LIKE '%creatinine%' THEN 'CREATININE'
    WHEN LOWER(v_test_name) LIKE '%urea%' OR LOWER(v_test_name) LIKE '%bun%' THEN 'BUN'
    WHEN LOWER(v_test_name) LIKE '%egfr%' OR LOWER(v_test_name) LIKE '%glomerular filtration%' THEN 'EGFR'
    ELSE NULL
  END;
  
  -- Only insert if we have a valid parameter and numeric value
  IF v_parameter IS NOT NULL AND NEW.numeric_value IS NOT NULL THEN
    INSERT INTO lab_trend_history (
      user_id, parameter, value, unit, test_date, source_table, source_record_id
    ) VALUES (
      NEW.user_id, 
      v_parameter, 
      NEW.numeric_value, 
      COALESCE(NEW.unit, 'unknown'), 
      NEW.test_date, 
      'laboratory_results', 
      NEW.id
    )
    ON CONFLICT (user_id, parameter, test_date, source_table) DO UPDATE SET
      value = EXCLUDED.value,
      unit = EXCLUDED.unit;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for laboratory_results
CREATE TRIGGER trg_populate_lab_trend_history
AFTER INSERT OR UPDATE ON laboratory_results
FOR EACH ROW
EXECUTE FUNCTION populate_lab_trend_history();