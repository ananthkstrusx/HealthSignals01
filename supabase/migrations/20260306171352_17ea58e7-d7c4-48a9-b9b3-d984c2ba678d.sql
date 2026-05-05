-- Mark legacy/invalid scan rows as non-displayable
-- This prevents them from appearing even if read filters are somehow bypassed
UPDATE public.acuvital_scans
SET sqi_threshold_passed = false
WHERE (frames_captured IS NULL OR frames_captured = 0)
   OR convergence_status IN ('legacy_import', 'converging');