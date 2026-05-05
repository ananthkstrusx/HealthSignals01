
-- Add 'fitztype' column (if not present) and drop/correct any misnamed/duplicate ones

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'lab_calibration'
      AND column_name = 'fitztype'
  ) THEN
    ALTER TABLE public.lab_calibration ADD COLUMN fitztype text;
  END IF;
END $$;

-- Optionally, if you created a 'fitzType' or similar case-sensitive column you don't want, drop it (safe if not present)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public'
    AND table_name = 'lab_calibration'
    AND column_name = 'fitzType'
  ) THEN
    ALTER TABLE public.lab_calibration DROP COLUMN fitzType;
  END IF;
END $$;
