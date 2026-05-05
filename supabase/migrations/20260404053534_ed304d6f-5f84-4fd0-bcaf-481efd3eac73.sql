ALTER TABLE public.acuvital_learned_coefficients
  ADD COLUMN IF NOT EXISTS circadian_coefficients JSONB,
  ADD COLUMN IF NOT EXISTS nce_coefficients JSONB;