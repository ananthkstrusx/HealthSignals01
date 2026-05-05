-- Insert/Update correlation coefficients for new AI modules using correct column names
INSERT INTO public.ai_wellbeing_correlation_coefficients (module_name, correlation_coefficient, validation_studies, last_updated, updated_by)
VALUES 
  ('ai_cancer', 0.75, '{"studies": ["Cancer Risk Assessment Study 2024"], "sample_size": 1500}'::jsonb, now(), auth.uid()),
  ('ai_ad', 0.82, '{"studies": ["Alzheimer Disease Prediction Study 2024"], "sample_size": 2000}'::jsonb, now(), auth.uid()),
  ('ai_genomics', 0.78, '{"studies": ["Genomics Risk Stratification Study 2024"], "sample_size": 1200}'::jsonb, now(), auth.uid()),
  ('ai_eye', 0.71, '{"studies": ["Eye Health Analysis Study 2024"], "sample_size": 800}'::jsonb, now(), auth.uid())
ON CONFLICT (module_name) DO UPDATE SET
  correlation_coefficient = EXCLUDED.correlation_coefficient,
  validation_studies = EXCLUDED.validation_studies,
  last_updated = now(),
  updated_by = auth.uid();