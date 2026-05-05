
-- Add additional calibration columns to lab_calibration table
ALTER TABLE public.lab_calibration
  ADD COLUMN total_cholesterol numeric,
  ADD COLUMN glucose numeric,
  ADD COLUMN bilirubin numeric,
  ADD COLUMN pulse numeric,
  ADD COLUMN spO2 numeric,
  ADD COLUMN systolic_bp numeric,
  ADD COLUMN diastolic_bp numeric,
  ADD COLUMN hrv numeric,
  ADD COLUMN respiration_rate numeric;
