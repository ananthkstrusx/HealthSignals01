-- Update correlation coefficients to include ASD 360 and update existing ones
INSERT INTO public.ai_wellbeing_correlation_coefficients (module_name, correlation_coefficient, validation_studies, last_updated, updated_by)
VALUES 
  ('ai_asd_360', 0.85, '{"studies": ["ASD 360 Screening Validation Study 2024"], "sample_size": 1800}'::jsonb, now(), auth.uid())
ON CONFLICT (module_name) DO UPDATE SET
  correlation_coefficient = EXCLUDED.correlation_coefficient,
  validation_studies = EXCLUDED.validation_studies,
  last_updated = now(),
  updated_by = auth.uid();