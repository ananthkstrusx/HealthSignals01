
-- Update reference values for FMI in neuropsych_index_reference_ranges
UPDATE public.neuropsych_index_reference_ranges
SET
  normal_min = 0.5,
  normal_max = 1.2,
  abnormal_threshold = 1.2,
  evaluation_direction = '>',
  reference_model = 'Facial Action Coding System (FACS)',
  unit = NULL,
  updated_at = now()
WHERE index_key = 'FMI';
