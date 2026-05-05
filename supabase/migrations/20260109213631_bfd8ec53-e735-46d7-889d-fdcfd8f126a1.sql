-- Add temperature_unit column to regional_settings table
ALTER TABLE public.regional_settings 
ADD COLUMN IF NOT EXISTS temperature_unit text DEFAULT 'celsius' 
CHECK (temperature_unit IN ('celsius', 'fahrenheit'));

-- Set default based on region (North America = fahrenheit, others = celsius)
UPDATE public.regional_settings 
SET temperature_unit = CASE 
  WHEN region = 'North America' THEN 'fahrenheit'
  ELSE 'celsius'
END
WHERE temperature_unit IS NULL;