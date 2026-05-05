-- Clean up old fixed offset records from biomarker_calibration_settings
-- These are no longer used since we switched to affine α/β coefficients stored in localStorage
DELETE FROM biomarker_calibration_settings 
WHERE biomarker_type IN ('systolic_bp', 'diastolic_bp', 'heart_rate');