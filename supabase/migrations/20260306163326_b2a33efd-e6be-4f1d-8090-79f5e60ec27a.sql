-- Update active learned coefficients to use corrected BP base values
-- This fixes the overestimation issue where systolic_base=118.82 overrides code defaults
UPDATE acuvital_learned_coefficients
SET 
  bp_ptt_coefficients = jsonb_set(
    jsonb_set(
      bp_ptt_coefficients::jsonb,
      '{systolic_base}',
      '95'
    ),
    '{diastolic_base}',
    '60'
  ),
  updated_at = now()
WHERE is_active = true;