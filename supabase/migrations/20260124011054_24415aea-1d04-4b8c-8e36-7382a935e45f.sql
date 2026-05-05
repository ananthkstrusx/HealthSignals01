-- Fix existing scans to be visible (sqi_threshold_passed = true for quality >= 40)
UPDATE vitalfusion_v2_scans 
SET sqi_threshold_passed = true 
WHERE signal_quality_score >= 40 
  AND (sqi_threshold_passed = false OR sqi_threshold_passed IS NULL);

-- Assign vital category to existing outputs
UPDATE vitalfusion_v2_outputs
SET metric_category = 'vital'
WHERE metric_type IN ('heart_rate', 'hrv', 'hrv_sdnn', 'hrv_rmssd', 'hrv_pnn50', 'hrv_lf_power', 'hrv_hf_power', 'hrv_lf_hf_ratio', 'systolic_bp', 'diastolic_bp', 'respiratory_rate', 'spo2', 'stress', 'fatigue', 'temperature')
  AND metric_category IS NULL;

-- Assign metabolic category
UPDATE vitalfusion_v2_outputs
SET metric_category = 'metabolic'
WHERE metric_type IN ('hemoglobin', 'hematocrit', 'glucose', 'blood_glucose', 'hba1c', 'cholesterol')
  AND metric_category IS NULL;

-- Assign electrolyte category
UPDATE vitalfusion_v2_outputs
SET metric_category = 'electrolyte'
WHERE metric_type IN ('sodium', 'potassium', 'chloride', 'calcium', 'magnesium')
  AND metric_category IS NULL;

-- Assign renal category
UPDATE vitalfusion_v2_outputs
SET metric_category = 'renal'
WHERE metric_type IN ('creatinine', 'urea', 'egfr', 'bun')
  AND metric_category IS NULL;

-- Delete any bilirubin outputs (unauthorized biomarker)
DELETE FROM vitalfusion_v2_outputs
WHERE metric_type = 'bilirubin';