
-- Update reference values for SSI in neuropsych_index_reference_ranges
UPDATE public.neuropsych_index_reference_ranges
SET
  normal_min = 4.0,
  normal_max = 6.5,
  abnormal_threshold = 6.5,
  evaluation_direction = '>',
  reference_model = 'LIWC, VADER',
  unit = NULL,
  updated_at = now()
WHERE index_key = 'SSI';
