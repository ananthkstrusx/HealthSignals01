-- Mark old incorrect BP readings as suppressed
-- These were stored before the calibration was set to 107/74
-- They show 160-172/103-109 which is incorrect and pollutes the trends chart

UPDATE acuvital_outputs
SET 
  is_suppressed = true,
  suppression_reason = 'Pre-calibration data cleanup - values do not match current calibration anchors'
WHERE metric_type IN ('systolic_bp', 'diastolic_bp')
  AND is_suppressed = false
  AND (
    (metric_type = 'systolic_bp' AND value > 140) OR
    (metric_type = 'diastolic_bp' AND value > 95)
  )
  AND created_at < '2026-02-01 22:00:00+00';