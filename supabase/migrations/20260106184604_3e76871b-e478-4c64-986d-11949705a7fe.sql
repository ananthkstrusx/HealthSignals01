-- Remove fixed offset calibration records for the user
-- The affine personalization system stores coefficients in localStorage/calibrationStateMachine
-- Fixed offsets in biomarker_calibration_settings are no longer used for BP/HR

DELETE FROM biomarker_calibration_settings 
WHERE user_id = '525f5a5a-125a-4ce8-a3f7-df9aef1235f5'
  AND biomarker_type IN ('systolic_bp', 'diastolic_bp', 'heart_rate');

-- Add a comment to the table for documentation
COMMENT ON TABLE biomarker_calibration_settings IS 'Legacy calibration settings. BP/HR calibration now uses affine personalization via VitalFusion calibration state machine.';