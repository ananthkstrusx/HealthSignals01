-- Migrate scans from vitalfusion_v2_scans to acuvital_scans
INSERT INTO acuvital_scans (
  id, user_id, scan_timestamp, scan_mode, scan_duration_seconds,
  signal_quality_score, convergence_status, roi_stability_passed,
  temporal_smoothing_passed, sqi_threshold_passed, frames_captured, fps_achieved,
  processing_duration_ms, created_at
)
SELECT 
  id, user_id, 
  COALESCE(scan_timestamp, created_at, now()), 
  COALESCE(scan_mode, 'face'), 30,
  LEAST(99.999, GREATEST(0, COALESCE(signal_quality_score, 50))), 
  convergence_status, 
  COALESCE(roi_stability_passed, true),
  COALESCE(temporal_smoothing_passed, true), 
  COALESCE(sqi_threshold_passed, true), 
  COALESCE(frames_captured, 0), 
  COALESCE(fps_achieved, 30),
  processing_duration_ms, created_at
FROM vitalfusion_v2_scans
ON CONFLICT (id) DO NOTHING;

-- Migrate outputs from vitalfusion_v2_outputs to acuvital_outputs
INSERT INTO acuvital_outputs (
  id, scan_id, user_id, domain, metric_type, value, confidence_score,
  display_eligibility, trend_direction, is_suppressed, created_at
)
SELECT 
  o.id, o.scan_id, s.user_id,
  CASE 
    WHEN o.metric_category = 'vital' THEN 'vitals'
    WHEN o.metric_category = 'metabolic' THEN 'metabolic'
    WHEN o.metric_category = 'electrolyte' THEN 'electrolytes'
    WHEN o.metric_category = 'renal' THEN 'renal'
    ELSE 'vitals'
  END,
  o.metric_type, o.value, o.confidence_score,
  COALESCE(o.display_eligibility, 'numeric'), 
  o.trend_direction, 
  false,
  o.created_at
FROM vitalfusion_v2_outputs o
JOIN vitalfusion_v2_scans s ON s.id = o.scan_id
ON CONFLICT (id) DO NOTHING;