
-- Add Fitzpatrick-scale adaptation values to calibration record
ALTER TABLE public.lab_calibration
  ADD COLUMN fitz_mi numeric,
  ADD COLUMN fitz_gain numeric,
  ADD COLUMN fitz_curve text;

-- (No further policies needed; RLS is already enforced per-user.)
