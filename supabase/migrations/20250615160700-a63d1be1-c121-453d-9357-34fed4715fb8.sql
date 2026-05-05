
-- Update reference values for NPRS in neuropsych_index_reference_ranges
UPDATE public.neuropsych_index_reference_ranges
SET
  normal_min = 50,
  normal_max = 150,
  abnormal_threshold = 150,
  evaluation_direction = '>',
  reference_model = 'DSM-5, Structured Clinical Assessments',
  unit = NULL,
  updated_at = now()
WHERE index_key = 'NPRS';
