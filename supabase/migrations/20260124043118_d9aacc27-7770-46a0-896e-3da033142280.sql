-- v7.4.0: Delete contaminated HR records (stuck values 40, 60, 65, 68, 72, 77, 93)
-- These are artifacts from baseline fallbacks and signal processing failures

DELETE FROM vitalfusion_v2_outputs 
WHERE metric_type = 'heart_rate' 
AND value IN (40, 60, 65, 68, 72, 77, 93);

-- Also clean up any BP records that used the old stuck defaults
DELETE FROM vitalfusion_v2_outputs 
WHERE metric_type = 'systolic_bp' 
AND value IN (120, 123);

DELETE FROM vitalfusion_v2_outputs 
WHERE metric_type = 'diastolic_bp' 
AND value IN (80, 82);